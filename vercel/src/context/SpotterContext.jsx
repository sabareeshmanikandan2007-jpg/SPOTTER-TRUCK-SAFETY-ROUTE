import { useEffect, useRef, useState } from 'react'
import { SpotterContext } from './spotterContextInstance'
import {
  DEFAULT_ANALYSIS,
  TRIP_HISTORY_RECORDS,
} from '../data/mockRoutes'
import {
  analyzeRoutesApi,
  checkApiHealth,
  fetchTripDetailApi,
  fetchTripsApi,
} from '../services/apiClient'
import { analyzeWithDirectOsrmFallback } from '../utils/osrmFallback'

const INITIAL_NOTIFICATIONS = [
  {
    id: 'n-1',
    title: 'High Crosswind Advisory on I-80',
    detail: 'Cheyenne Gap corridor gusts forecasted at 48 mph (+6h window).',
    time: '8m ago',
    severity: 'High',
    read: false,
  },
  {
    id: 'n-2',
    title: 'Route B Cleared for Chicago → Denver',
    detail: 'Safest corridor avoids 42 miles of freezing rain.',
    time: '24m ago',
    severity: 'Low',
    read: false,
  },
  {
    id: 'n-3',
    title: 'Lake-Effect Snow Watch near Buffalo',
    detail: 'Route A on Detroit → Buffalo flagged Severe risk.',
    time: '1h ago',
    severity: 'Severe',
    read: true,
  },
]

const INITIAL_SETTINGS = {
  defaultWeight: 42000,
  defaultInterval: 25,
  priorityMode: 'safety-first',
  windAlertThreshold: 40,
  snowAlertThreshold: 1.5,
  autoRerouteSevere: true,
  apiBaseUrl: '/api',
}

export function SpotterProvider({ children }) {
  const [currentAnalysis, setCurrentAnalysis] = useState(DEFAULT_ANALYSIS)
  const [selectedRouteId, setSelectedRouteId] = useState(DEFAULT_ANALYSIS.recommendedRouteId)
  const [tripHistory, setTripHistory] = useState(TRIP_HISTORY_RECORDS)
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)
  const [settings, setSettings] = useState(INITIAL_SETTINGS)
  const [toastMessage, setToastMessage] = useState(null)
  const [apiStatus, setApiStatus] = useState('checking') // 'connected' | 'offline' | 'checking'
  const userCommittedRef = useRef(false)

  const showToast = (message) => {
    setToastMessage(message)
    setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev))
    }, 3200)
  }

  // Hydrate health status, persisted Trip History, and real OSRM initial corridor
  useEffect(() => {
    let active = true
    async function hydrateFromBackend() {
      try {
        await checkApiHealth()
        if (!active) return
        setApiStatus('connected')

        const tripsData = await fetchTripsApi()
        if (!active) return
        const backendTrips = Array.isArray(tripsData?.trips) ? tripsData.trips : []
        if (backendTrips.length > 0) {
          setTripHistory((prev) => {
            const backendIds = new Set(backendTrips.map((t) => t.id))
            const remainingMock = prev.filter((t) => !backendIds.has(t.id))
            return [...backendTrips, ...remainingMock]
          })
        }

        // Upgrade initial default analysis from curved placeholder to real OSRM highway corridor
        if (!userCommittedRef.current) {
          const latestWithPayload = backendTrips.find((t) => t.hasFullPayload)
          if (latestWithPayload) {
            const persisted = await fetchTripDetailApi(latestWithPayload.id)
            if (active && !userCommittedRef.current && persisted?.routes) {
              setCurrentAnalysis(persisted)
              setSelectedRouteId(persisted.recommendedRouteId)
              return
            }
          }
          const liveDefault = await analyzeRoutesApi(DEFAULT_ANALYSIS.query)
          if (active && !userCommittedRef.current && liveDefault?.routes) {
            setCurrentAnalysis(liveDefault)
            setSelectedRouteId(liveDefault.recommendedRouteId)
          }
        }
      } catch {
        if (!active) return
        setApiStatus('offline')
        if (!userCommittedRef.current) {
          const osrmDirect = await analyzeWithDirectOsrmFallback(DEFAULT_ANALYSIS.query)
          if (active && !userCommittedRef.current && osrmDirect?.routes) {
            setCurrentAnalysis(osrmDirect)
            setSelectedRouteId(osrmDirect.recommendedRouteId)
          }
        }
      }
    }
    hydrateFromBackend()
    return () => {
      active = false
    }
  }, [])

  const commitAnalysis = (analysis) => {
    userCommittedRef.current = true
    setCurrentAnalysis(analysis)
    setSelectedRouteId(analysis.recommendedRouteId)

    if (analysis.source === 'django-rest-api') {
      setApiStatus('connected')
    }

    const rec = analysis.routes.find((r) => r.id === analysis.recommendedRouteId) || analysis.routes[1]
    const newTrip = {
      id: analysis.tripId || `TRP-${Math.floor(9050 + Math.random() * 900)}`,
      origin: analysis.query.origin,
      destination: analysis.query.destination,
      date: analysis.query.departureDate,
      departureTime: analysis.query.departureTime,
      loadWeight: analysis.query.loadWeight,
      selectedRoute: rec.title,
      selectedRouteId: rec.id,
      weatherRisk: rec.riskLevel,
      riskScore: rec.avgRiskScore,
      duration: rec.durationFormatted,
      distanceMiles: rec.distanceMiles,
      samplingInterval: analysis.query.samplingInterval,
      hasFullPayload: analysis.source === 'django-rest-api',
    }
    setTripHistory((prev) => [newTrip, ...prev.filter((t) => t.id !== newTrip.id)])
  }

  const loadTripAsAnalysis = async (tripRecord) => {
    userCommittedRef.current = true
    if (tripRecord?.hasFullPayload && tripRecord?.id) {
      try {
        const persisted = await fetchTripDetailApi(tripRecord.id)
        if (persisted?.routes) {
          setCurrentAnalysis(persisted)
          setSelectedRouteId(tripRecord.selectedRouteId || persisted.recommendedRouteId)
          return persisted
        }
      } catch {
        // Continue to API / OSRM lookup
      }
    }

    const params = {
      origin: tripRecord.origin,
      destination: tripRecord.destination,
      departureDate: tripRecord.date || tripRecord.departureDate || '2026-12-18',
      departureTime: tripRecord.departureTime || '08:30',
      loadWeight: tripRecord.loadWeight || 42000,
      samplingInterval: tripRecord.samplingInterval || 25,
    }

    try {
      const apiAnalysis = await analyzeRoutesApi(params)
      if (apiAnalysis?.routes) {
        setCurrentAnalysis(apiAnalysis)
        setSelectedRouteId(tripRecord.selectedRouteId || apiAnalysis.recommendedRouteId)
        return apiAnalysis
      }
    } catch {
      // Fallback to direct OSRM road lookup
    }

    const osrmAnalysis = await analyzeWithDirectOsrmFallback(params)
    setCurrentAnalysis(osrmAnalysis)
    setSelectedRouteId(tripRecord.selectedRouteId || osrmAnalysis.recommendedRouteId)
    return osrmAnalysis
  }

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  const updateSettings = (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }))
    showToast('Fleet preferences saved.')
  }

  const selectedRoute =
    currentAnalysis.routes.find((r) => r.id === selectedRouteId) ||
    currentAnalysis.routes[1] ||
    currentAnalysis.routes[0]

  return (
    <SpotterContext.Provider
      value={{
        currentAnalysis,
        selectedRouteId,
        selectedRoute,
        setSelectedRouteId,
        commitAnalysis,
        loadTripAsAnalysis,
        tripHistory,
        notifications,
        markAllNotificationsRead,
        settings,
        updateSettings,
        toastMessage,
        showToast,
        apiStatus,
      }}
    >
      {children}
    </SpotterContext.Provider>
  )
}
