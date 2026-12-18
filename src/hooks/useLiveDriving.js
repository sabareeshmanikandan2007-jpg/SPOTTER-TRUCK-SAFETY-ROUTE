import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { haversineMiles } from '../utils/routeGeometry'
import { formatDuration } from '../utils/riskUtils'

function computeDirectionLabel(fromCoords, toCoords) {
  if (!fromCoords || !toCoords) return 'Continue on route'
  const dLat = toCoords[0] - fromCoords[0]
  const dLng = toCoords[1] - fromCoords[1]
  const angle = (Math.atan2(dLng, dLat) * 180) / Math.PI
  const normalized = (angle + 360) % 360
  if (normalized >= 337.5 || normalized < 22.5) return 'Head north'
  if (normalized < 67.5) return 'Head northeast'
  if (normalized < 112.5) return 'Head east'
  if (normalized < 157.5) return 'Head southeast'
  if (normalized < 202.5) return 'Head south'
  if (normalized < 247.5) return 'Head southwest'
  if (normalized < 292.5) return 'Head west'
  return 'Head northwest'
}

export function useLiveDriving(activeRoute, originCoords) {
  const [isDriving, setIsDriving] = useState(false)
  const [startedAtMs, setStartedAtMs] = useState(null)
  const [gpsCoords, setGpsCoords] = useState(null)
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [recenterTick, setRecenterTick] = useState(0)
  const [reportedHazards, setReportedHazards] = useState([])
  const watchIdRef = useRef(null)

  const liveCoords = useMemo(
    () => gpsCoords || originCoords || activeRoute?.polyline?.[0] || [11.0168, 76.9558],
    [gpsCoords, originCoords, activeRoute]
  )

  useEffect(() => {
    if (!isDriving) {
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current)
        watchIdRef.current = null
      }
      return undefined
    }

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          setGpsCoords([
            Number(pos.coords.latitude.toFixed(5)),
            Number(pos.coords.longitude.toFixed(5)),
          ])
        },
        () => {
          // Keep anchored at originCoords if GPS updates are unavailable
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
      )
    }

    return () => {
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current)
        watchIdRef.current = null
      }
    }
  }, [isDriving])

  const nextWaypoint = useMemo(() => {
    const poly = activeRoute?.polyline || []
    if (poly.length < 2) return null
    // Find closest polyline point to current GPS and look slightly ahead
    let closestIdx = 0
    let minDist = Infinity
    for (let i = 0; i < poly.length; i++) {
      const d = haversineMiles(liveCoords[0], liveCoords[1], poly[i][0], poly[i][1])
      if (d < minDist) {
        minDist = d
        closestIdx = i
      }
    }
    const targetIdx = Math.min(poly.length - 1, closestIdx + 8)
    return poly[targetIdx]
  }, [activeRoute, liveCoords])

  const directionText = useMemo(
    () => computeDirectionLabel(liveCoords, nextWaypoint),
    [liveCoords, nextWaypoint]
  )

  const nextCheckpoint = useMemo(() => {
    const cps = activeRoute?.checkpoints || []
    if (!cps.length) return null
    let best = cps[0]
    let minDist = Infinity
    for (const cp of cps) {
      const d = haversineMiles(liveCoords[0], liveCoords[1], cp.lat, cp.lng)
      if (d < minDist) {
        minDist = d
        best = cp
      }
    }
    return best
  }, [activeRoute, liveCoords])

  const remainingMiles = activeRoute?.distanceMiles || 0
  const remainingKm = Math.round(remainingMiles * 1.60934)
  const remainingFormatted = formatDuration(activeRoute?.estimatedHours || 0)

  const arrivalClock = useMemo(() => {
    if (!startedAtMs) return '--:--'
    const eta = new Date(startedAtMs + (activeRoute?.estimatedHours || 0) * 3600 * 1000)
    return eta.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }, [startedAtMs, activeRoute?.estimatedHours])

  const startDriving = useCallback(() => {
    setStartedAtMs(Date.now())
    setIsDriving(true)
    setRecenterTick((t) => t + 1)
  }, [])

  const stopDriving = useCallback(() => {
    setIsDriving(false)
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
  }, [])

  const recenter = useCallback(() => {
    setRecenterTick((t) => t + 1)
  }, [])

  const reportHazard = useCallback(() => {
    setReportedHazards((prev) => [
      ...prev,
      {
        id: `haz-rep-${Date.now()}`,
        lat: liveCoords[0],
        lng: liveCoords[1],
        reportedAt: new Date().toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
        }),
      },
    ])
  }, [liveCoords])

  return {
    isDriving,
    liveCoords,
    voiceEnabled,
    recenterTick,
    directionText,
    nextCheckpoint,
    remainingMiles,
    remainingKm,
    remainingFormatted,
    arrivalClock,
    reportedHazards,
    startDriving,
    stopDriving,
    recenter,
    toggleVoice: () => setVoiceEnabled((v) => !v),
    reportHazard,
  }
}
