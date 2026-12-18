import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { interpolateAlongPolyline } from '../utils/routeGeometry'
import { formatDuration } from '../utils/riskUtils'

function computeBearing(p1, p2) {
  if (!p1 || !p2) return 0
  const lat1 = (p1[0] * Math.PI) / 180
  const lat2 = (p2[0] * Math.PI) / 180
  const dLon = ((p2[1] - p1[1]) * Math.PI) / 180
  const y = Math.sin(dLon) * Math.cos(lat2)
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon)
  const deg = (Math.atan2(y, x) * 180) / Math.PI
  return (deg + 360) % 360
}

export function useRouteSimulation(activeRoute) {
  const [isActive, setIsActive] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [following, setFollowing] = useState(true)
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [speedMultiplier, setSpeedMultiplier] = useState(1)
  const [progress, setProgress] = useState(0)

  const lastSpokenCpRef = useRef(null)

  const polyline = useMemo(() => activeRoute?.polyline || [], [activeRoute])
  const checkpoints = useMemo(() => activeRoute?.checkpoints || [], [activeRoute])
  const totalMiles = activeRoute?.distanceMiles || 1000
  const totalHours = activeRoute?.estimatedHours || 15

  useEffect(() => {
    if (!isActive || !isPlaying) return undefined
    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + 0.002 * speedMultiplier
        if (next >= 1) {
          setIsPlaying(false)
          return 1
        }
        return next
      })
    }, 120)
    return () => clearInterval(timer)
  }, [isActive, isPlaying, speedMultiplier])

  const currentPosition = useMemo(
    () => interpolateAlongPolyline(polyline, progress),
    [polyline, progress]
  )

  const aheadPosition = useMemo(
    () => interpolateAlongPolyline(polyline, Math.min(1, progress + 0.015)),
    [polyline, progress]
  )

  const bearingDeg = useMemo(
    () => computeBearing(currentPosition, aheadPosition),
    [currentPosition, aheadPosition]
  )

  const coveredMiles = Math.round(progress * totalMiles)
  const remainingMiles = Math.max(0, totalMiles - coveredMiles)
  const remainingHours = Math.max(0, totalHours * (1 - progress))
  const remainingFormatted = formatDuration(remainingHours)

  const nextCheckpoint = useMemo(() => {
    if (!checkpoints.length || progress >= 1) return null
    return (
      checkpoints.find((cp) => cp.distanceMiles >= coveredMiles) ||
      checkpoints[checkpoints.length - 1]
    )
  }, [checkpoints, coveredMiles, progress])

  const distanceToNextCp = nextCheckpoint
    ? Math.max(0, nextCheckpoint.distanceMiles - coveredMiles)
    : remainingMiles

  const currentSpeedMph =
    isActive && isPlaying && progress < 1
      ? Math.round(totalMiles / Math.max(0.5, totalHours))
      : 0

  useEffect(() => {
    if (!isActive || !isPlaying || !voiceEnabled || !nextCheckpoint) return
    if (lastSpokenCpRef.current === nextCheckpoint.id) return
    if (distanceToNextCp <= 12 && typeof window !== 'undefined' && window.speechSynthesis) {
      lastSpokenCpRef.current = nextCheckpoint.id
      try {
        window.speechSynthesis.cancel()
        const msg = new SpeechSynthesisUtterance(
          `Approaching ${nextCheckpoint.shortName}. ${nextCheckpoint.riskLevel} weather risk. Wind ${nextCheckpoint.windSpeed} miles per hour.`
        )
        msg.rate = 1.05
        window.speechSynthesis.speak(msg)
      } catch {
        // Ignore speech synthesis restrictions
      }
    }
  }, [isActive, isPlaying, voiceEnabled, nextCheckpoint, distanceToNextCp])

  const startSimulation = useCallback(() => {
    setProgress(0)
    setIsActive(true)
    setIsPlaying(true)
    setFollowing(true)
    lastSpokenCpRef.current = null
  }, [])

  const stopSimulation = useCallback(() => {
    setIsActive(false)
    setIsPlaying(false)
    setProgress(0)
    lastSpokenCpRef.current = null
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
  }, [])

  const togglePlay = useCallback(() => {
    setProgress((p) => {
      if (p >= 1) {
        setIsPlaying(true)
        return 0
      }
      setIsPlaying((prev) => !prev)
      return p
    })
  }, [])

  const cycleSpeed = useCallback(() => {
    setSpeedMultiplier((prev) => (prev === 1 ? 2 : prev === 2 ? 5 : 1))
  }, [])

  return {
    isActive,
    isPlaying,
    following,
    voiceEnabled,
    speedMultiplier,
    progress,
    currentPosition,
    bearingDeg,
    coveredMiles,
    remainingMiles,
    remainingFormatted,
    currentSpeedMph,
    nextCheckpoint,
    distanceToNextCp,
    startSimulation,
    stopSimulation,
    togglePlay,
    toggleFollow: () => setFollowing((f) => !f),
    toggleVoice: () => setVoiceEnabled((v) => !v),
    cycleSpeed,
  }
}
