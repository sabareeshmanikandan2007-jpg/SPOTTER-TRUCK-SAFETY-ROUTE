import { useEffect, useState } from 'react'
import { SpotterContext } from './spotterContextInstance'
import {
  DEFAULT_ANALYSIS,
  TRIP_HISTORY_RECORDS,
  generateRouteAnalysis,
} from '../data/mockRoutes'
import {
  checkApiHealth,
  fetchTripDetailApi,
  fetchTripsApi,
} from '../services/apiClient'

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

  const showToast = (message) => {
    setToastMessage(message)
    setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev))
    }, 3200)
  }

  // Hydrate health status and persisted Trip History from Django REST API
  useEffect(() => {
    let active = true
    async function hydrateFromBackend() {
      try {
        await checkApiHealth()
        if (!active) return
        setApiStatus('connected')

        const tripsData = await fetchTripsApi()
        if (!active) return
        if (Array.isArray(tripsData?.trips) && tripsData.trips.length > 0) {
          setTripHistory((prev) => {
            const backendIds = new Set(tripsData.trips.map((t) => t.id))
            const remainingMock = prev.filter((t) => !backendIds.has(t.id))
            return [...tripsData.trips, ...remainingMock]
          })
        }
      } catch {
        if (active) setApiStatus('offline')
      }
    }
    hydrateFromBackend()
    return () => {
      active = false
    }
  }, [])

  const commitAnalysis = (analysis) => {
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
    if (tripRecord?.hasFullPayload && tripRecord?.id) {
      try {
        const persisted = await fetchTripDetailApi(tripRecord.id)
        if (persisted?.routes) {
          setCurrentAnalysis(persisted)
          setSelectedRouteId(tripRecord.selectedRouteId || persisted.recommendedRouteId)
          return persisted
        }
      } catch {
        // Fallback to local generator if persisted fetch fails
      }
    }

    const analysis = generateRouteAnalysis({
      origin: tripRecord.origin,
      destination: tripRecord.destination,
      departureDate: tripRecord.date || tripRecord.departureDate || '2026-12-16',
      departureTime: tripRecord.departureTime || '08:30',
      loadWeight: tripRecord.loadWeight || 42000,
      samplingInterval: tripRecord.samplingInterval || 25,
    })
    setCurrentAnalysis(analysis)
    setSelectedRouteId(tripRecord.selectedRouteId || analysis.recommendedRouteId)
    return analysis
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
