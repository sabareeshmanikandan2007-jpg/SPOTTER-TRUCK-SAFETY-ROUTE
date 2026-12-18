import { useEffect, useMemo, useState } from 'react'
import L from 'leaflet'
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
} from 'react-leaflet'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronDown,
  Clock,
  Info,
  Layers,
  Link2,
  LocateFixed,
  MapPin,
  Navigation,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import RiskBadge from '../common/RiskBadge'
import { getRiskMeta } from '../../utils/riskUtils'
import { interpolateAlongPolyline } from '../../utils/routeGeometry'
import { FREIGHT_LOCATIONS } from '../../data/mockLocations'
import { requestBrowserLocation } from '../../utils/geolocation'
import { useRouteSimulation } from '../../hooks/useRouteSimulation'
import { useLiveDriving } from '../../hooks/useLiveDriving'
import {
  SimulationHudOverlays,
  SimulationMapLayer,
} from './SimulationOverlays'
import {
  LiveDrivingHudOverlays,
  LiveDrivingMapLayer,
} from './LiveDrivingOverlays'

function createOriginPin() {
  return L.divIcon({
    className: 'spotter-nav-pin',
    html: `<div style="width:16px;height:16px;border-radius:9999px;background:#FFFFFF;border:4px solid #102A43;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  })
}

function createDestinationPin() {
  return L.divIcon({
    className: 'spotter-nav-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:#DC2626;color:#FFFFFF;border:2.5px solid #FFFFFF;box-shadow:0 3px 8px rgba(0,0,0,0.35);font-weight:800;font-size:12px;">D</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  })
}

function createRouteCalloutIcon(route, isSelected) {
  const bg = isSelected ? '#1D4ED8' : '#FFFFFF'
  const fg = isSelected ? '#FFFFFF' : '#1E293B'
  const border = isSelected ? '#1E40AF' : '#CBD5E1'
  const sub = isSelected ? '#DBEAFE' : '#64748B'

  return L.divIcon({
    className: 'spotter-route-callout',
    html: `<div style="display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:8px;background:${bg};color:${fg};border:1.5px solid ${border};box-shadow:0 4px 12px rgba(15,23,42,0.22);white-space:nowrap;font-family:Inter,sans-serif;cursor:pointer;">
      <span style="font-size:11px;font-weight:700;line-height:1.1;">${route.durationFormatted}</span>
      <span style="font-size:10px;font-weight:600;color:${sub};">${route.distanceMiles.toLocaleString()} mi</span>
    </div>`,
    iconSize: [130, 28],
    iconAnchor: [65, 14],
  })
}

function createHazardBadgeIcon(level) {
  const meta = getRiskMeta(level)
  return L.divIcon({
    className: 'spotter-hazard-badge',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:9999px;background:${meta.color};color:#FFFFFF;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.3);font-weight:800;font-size:11px;">!</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  })
}

function NavMapViewport({ originCoords, destinationCoords, focusedCheckpoint }) {
  const map = useMap()

  useEffect(() => {
    if (!originCoords || !destinationCoords) return
    const bounds = L.latLngBounds([originCoords, destinationCoords])
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 7 })
  }, [map, originCoords, destinationCoords])

  useEffect(() => {
    if (!focusedCheckpoint) return
    map.flyTo([focusedCheckpoint.lat, focusedCheckpoint.lng], Math.max(map.getZoom(), 7), {
      duration: 0.6,
    })
  }, [map, focusedCheckpoint])

  return null
}

function getRiskMeterScore(riskLevel) {
  if (riskLevel === 'Low') return '1/4'
  if (riskLevel === 'Moderate') return '2/4'
  if (riskLevel === 'High') return '3/4'
  return '4/4'
}

export default function DriverNavigationView({
  analysis,
  selectedRouteId,
  onSelectRoute,
  onBackToComparison,
  onReanalyzeCorridor,
  onNotify,
}) {
  const [originInput, setOriginInput] = useState(analysis.query.origin)
  const [originCoordsOverride, setOriginCoordsOverride] = useState(null)
  const [destInput, setDestInput] = useState(analysis.query.destination)
  const [stopInput, setStopInput] = useState('')
  const [showStopInput, setShowStopInput] = useState(false)
  const [showTripSettings, setShowTripSettings] = useState(false)
  const [departureDate, setDepartureDate] = useState(analysis.query.departureDate)
  const [departureTime, setDepartureTime] = useState(analysis.query.departureTime)
  const [loadWeight, setLoadWeight] = useState(Number(analysis.query.loadWeight) || 42000)
  const [samplingInterval, setSamplingInterval] = useState(
    Number(analysis.query.samplingInterval) || 25
  )

  const [expandedDetailsRouteId, setExpandedDetailsRouteId] = useState(null)
  const [showWeatherOverlay, setShowWeatherOverlay] = useState(true)
  const [focusedCheckpoint, setFocusedCheckpoint] = useState(null)
  const [copied, setCopied] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)

  const selectedRoute =
    analysis.routes.find((r) => r.id === selectedRouteId) ||
    analysis.routes.find((r) => r.recommended) ||
    analysis.routes[1]

  const sim = useRouteSimulation(selectedRoute)
  const driving = useLiveDriving(selectedRoute, analysis.query.originCoords)

  const originIcon = useMemo(() => createOriginPin(), [])
  const destIcon = useMemo(() => createDestinationPin(), [])

  const center = useMemo(() => {
    const [oLat, oLng] = analysis.query.originCoords
    const [dLat, dLng] = analysis.query.destinationCoords
    return [(oLat + dLat) / 2, (oLng + dLng) / 2]
  }, [analysis.query.originCoords, analysis.query.destinationCoords])

  const hazardCheckpoints = useMemo(
    () => selectedRoute.checkpoints.filter((cp) => cp.riskLevel !== 'Low'),
    [selectedRoute.checkpoints]
  )

  const handleSwap = async () => {
    const nextOrigin = destInput
    const nextDest = originInput
    setOriginInput(nextOrigin)
    setDestInput(nextDest)
    setOriginCoordsOverride(null)
    if (!onReanalyzeCorridor) return
    setIsUpdating(true)
    try {
      await onReanalyzeCorridor({
        origin: nextOrigin,
        destination: nextDest,
        departureDate,
        departureTime,
        loadWeight,
        samplingInterval,
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const handleApplyRoute = async (e) => {
    e.preventDefault()
    if (!originInput.trim() || !destInput.trim()) return
    if (originInput.trim().toLowerCase() === destInput.trim().toLowerCase()) return
    if (!onReanalyzeCorridor) return
    setIsUpdating(true)
    try {
      await onReanalyzeCorridor({
        origin: originInput.trim(),
        ...(originCoordsOverride ? { originCoords: originCoordsOverride } : {}),
        destination: destInput.trim(),
        departureDate,
        departureTime,
        loadWeight,
        samplingInterval,
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const handleReset = () => {
    setOriginInput(analysis.query.origin)
    setOriginCoordsOverride(null)
    setDestInput(analysis.query.destination)
    setStopInput('')
    setShowStopInput(false)
    setShowTripSettings(false)
    sim.stopSimulation()
    setFocusedCheckpoint(null)
    onNotify?.('Reset driver route controls.')
  }

  const handleUseCurrentGps = async () => {
    try {
      const gps = await requestBrowserLocation()
      setOriginInput(gps.label)
      setOriginCoordsOverride(gps.coords)
      onNotify?.(`Live GPS detected (${gps.coords[0]}, ${gps.coords[1]}). Updating route...`)
      if (onReanalyzeCorridor && destInput.trim()) {
        setIsUpdating(true)
        try {
          await onReanalyzeCorridor({
            origin: gps.label,
            originCoords: gps.coords,
            destination: destInput.trim(),
            departureDate,
            departureTime,
            loadWeight,
            samplingInterval,
          })
        } finally {
          setIsUpdating(false)
        }
      }
    } catch {
      onNotify?.('Location permission denied or unavailable.')
    }
  }

  const handleCopyLink = () => {
    const shareText = `SPOTTER Route: ${analysis.query.origin} -> ${analysis.query.destination} | ${selectedRoute.title} (${selectedRoute.durationFormatted}, ${selectedRoute.distanceMiles} mi, Avg Risk ${selectedRoute.avgRiskScore}/100)`
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText).catch(() => {})
    }
    setCopied(true)
    onNotify?.('Route summary & link copied for driver dispatch.')
    setTimeout(() => setCopied(false), 2000)
  }

  const handleStartDriving = (routeId) => {
    onSelectRoute(routeId)
    setFocusedCheckpoint(null)
    sim.stopSimulation()
    driving.startDriving()
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden flex flex-col lg:flex-row min-h-[700px]">
      {/* LEFT PANEL: Image 3 Route Planner & Route Options Sidebar */}
      <aside className="w-full lg:w-[410px] xl:w-[435px] border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col bg-white shrink-0 max-h-[780px]">
        {/* Top Back Bar */}
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
          <button
            type="button"
            onClick={() => {
              sim.stopSimulation()
              onBackToComparison?.()
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102A43] hover:text-[#14B8A6] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Comparison & Weather
          </button>

          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">
            Driver Mode
          </span>
        </div>

        {/* Image 3 Inputs + Trip Settings + Analyze Safe Routes / Reset */}
        <form onSubmit={handleApplyRoute} className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2 rounded-xl border border-slate-300 focus-within:border-[#2563EB] px-3 py-2 bg-white">
                <span className="h-3 w-3 rounded-full border-2 border-[#102A43] shrink-0" />
                <input
                  type="text"
                  list="spotter-hubs-list"
                  value={originInput}
                  onChange={(e) => {
                    setOriginInput(e.target.value)
                    setOriginCoordsOverride(null)
                  }}
                  placeholder="Starting city or freight hub"
                  className="w-full text-xs font-medium text-[#172B4D] outline-none bg-transparent"
                />
                <button
                  type="button"
                  onClick={handleUseCurrentGps}
                  title="Use current GPS hub"
                  className="text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                >
                  <LocateFixed className="h-3.5 w-3.5" />
                </button>
                {originInput && (
                  <button
                    type="button"
                    onClick={() => setOriginInput('')}
                    aria-label="Clear origin"
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {showStopInput && (
                <div className="flex items-center gap-2 rounded-xl border border-slate-300 focus-within:border-[#2563EB] px-3 py-2 bg-slate-50">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" />
                  <input
                    type="text"
                    list="spotter-hubs-list"
                    value={stopInput}
                    onChange={(e) => setStopInput(e.target.value)}
                    placeholder="Optional waypoint (e.g. Omaha, NE)"
                    className="w-full text-xs font-medium text-[#172B4D] outline-none bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setStopInput('')
                      setShowStopInput(false)
                    }}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 rounded-xl border border-slate-300 focus-within:border-[#2563EB] px-3 py-2 bg-white">
                <MapPin className="h-3.5 w-3.5 text-red-600 shrink-0" />
                <input
                  type="text"
                  list="spotter-hubs-list"
                  value={destInput}
                  onChange={(e) => setDestInput(e.target.value)}
                  placeholder="Destination city or freight hub"
                  className="w-full text-xs font-medium text-[#172B4D] outline-none bg-transparent"
                />
                {destInput && (
                  <button
                    type="button"
                    onClick={() => setDestInput('')}
                    aria-label="Clear destination"
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSwap}
              title="Swap origin and destination"
              className="h-9 w-9 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowUpDown className="h-4 w-4" />
            </button>
          </div>

          <datalist id="spotter-hubs-list">
            {FREIGHT_LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.name} />
            ))}
          </datalist>

          {/* Compact Departure + Weight + Sampling Pill (Image 3 style) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowTripSettings((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-[11px] font-medium text-[#172B4D] cursor-pointer"
            >
              <Clock className="h-3 w-3 text-slate-500" />
              <span>
                {departureTime} • {Number(loadWeight).toLocaleString()} lb • {samplingInterval} mi
              </span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>

            <div className="flex items-center gap-3 text-[11px] font-semibold text-[#2563EB]">
              <button
                type="button"
                onClick={() => setShowStopInput((v) => !v)}
                className="inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Add Stop
              </button>
              <button
                type="button"
                onClick={() => setShowTripSettings((v) => !v)}
                className="inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <SlidersHorizontal className="h-3 w-3" /> Trip Settings
              </button>
            </div>
          </div>

          {showTripSettings && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Time
                </label>
                <input
                  type="time"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Load Weight (lb)
                </label>
                <input
                  type="number"
                  min={1000}
                  max={120000}
                  step={500}
                  value={loadWeight}
                  onChange={(e) => setLoadWeight(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Sample Interval
                </label>
                <select
                  value={samplingInterval}
                  onChange={(e) => setSamplingInterval(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                >
                  <option value={10}>10 miles</option>
                  <option value={25}>25 miles</option>
                  <option value={50}>50 miles</option>
                </select>
              </div>
            </div>
          )}

          {/* Analyze Safe Routes + Reset Buttons (Image 3 style) */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="submit"
              disabled={isUpdating}
              className="flex-1 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-bold py-2.5 px-4 shadow-xs transition-all cursor-pointer"
            >
              {isUpdating ? 'Analyzing Safe Routes...' : 'Analyze Safe Routes'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold py-2.5 px-3.5 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </form>

        {/* Route Options Header + Share Route */}
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between text-xs bg-slate-50/40">
          <span className="font-bold text-[#102A43]">Route Options</span>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
            {copied ? 'Route Shared' : 'Share Route'}
          </button>
        </div>

        {/* Scrollable Route Option Cards (Image 3 style) */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {analysis.routes.map((route) => {
            const isSelected = route.id === selectedRoute.id
            const isDetailsOpen = expandedDetailsRouteId === route.id
            const letter = route.code.replace('Route ', '')
            const alertCount = route.checkpoints.filter((cp) => cp.riskLevel !== 'Low').length
            const total = route.distanceMiles || 1
            const lowPct = (route.lowMiles / total) * 100
            const modPct = (route.moderateMiles / total) * 100
            const highPct = (route.highMiles / total) * 100
            const sevPct = ((route.severeMiles + (route.noTravelMiles || 0)) / total) * 100

            return (
              <div
                key={route.id}
                onClick={() => {
                  sim.stopSimulation()
                  driving.stopDriving()
                  onSelectRoute(route.id)
                  setFocusedCheckpoint(null)
                }}
                className={`p-4 cursor-pointer transition-colors space-y-2.5 ${
                  isSelected ? 'bg-blue-50/45 border-l-4 border-[#2563EB]' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className="h-6 w-6 rounded-md text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5"
                      style={{ backgroundColor: route.color }}
                    >
                      {letter}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-[#102A43] leading-snug">
                        {route.code} — {route.corridorName}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {route.checkpointCount} checkpoints • Avg {route.avgRiskScore}/100
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-emerald-700 tabular-nums">
                      {route.durationFormatted}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {route.distanceMiles.toLocaleString()} mi
                    </p>
                  </div>
                </div>

                {/* Risk Progress Bar */}
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                  {lowPct > 0 && <div style={{ width: `${lowPct}%` }} className="bg-emerald-500" />}
                  {modPct > 0 && <div style={{ width: `${modPct}%` }} className="bg-amber-400" />}
                  {highPct > 0 && <div style={{ width: `${highPct}%` }} className="bg-orange-500" />}
                  {sevPct > 0 && <div style={{ width: `${sevPct}%` }} className="bg-red-600" />}
                </div>

                {/* Badges */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {route.recommended && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                      <ShieldCheck className="h-3 w-3" /> Safest Route
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">
                    Risk {getRiskMeterScore(route.riskLevel)}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium">
                    <AlertTriangle className="h-2.5 w-2.5 text-amber-500" /> {alertCount} Alerts
                  </span>
                </div>

                {/* Start Driving & View Details Buttons */}
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleStartDriving(route.id)
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-3.5 py-1.5 shadow-2xs cursor-pointer"
                  >
                    <Navigation className="h-3 w-3" />
                    Start Driving
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setExpandedDetailsRouteId((prev) => (prev === route.id ? null : route.id))
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[#102A43] text-[11px] font-semibold px-3 py-1.5 cursor-pointer"
                  >
                    <Info className="h-3 w-3 text-slate-400" />
                    {isDetailsOpen ? 'Hide Details' : 'View Details'}
                  </button>
                </div>

                {/* Expandable Checkpoints Details */}
                {isDetailsOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-2 pt-2.5 border-t border-slate-200/70 space-y-1.5 max-h-48 overflow-y-auto"
                  >
                    {route.checkpoints.map((cp, idx) => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => setFocusedCheckpoint(cp)}
                        className="w-full text-left rounded-lg border border-slate-200 bg-white hover:border-[#2563EB]/40 px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#102A43] truncate">
                            {idx + 1}. {cp.shortName} • {cp.distanceMiles} mi
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {cp.arrivalTime} • {cp.windSpeed} mph • {cp.rainfall} in/h
                          </p>
                        </div>
                        <RiskBadge level={cp.riskLevel} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </aside>

      {/* RIGHT PANEL: Full-Height Interactive Map + Live Driving Simulation */}
      <div className="flex-1 relative min-h-[540px] lg:min-h-[700px]">
        <MapContainer center={center} zoom={5} zoomControl={false} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ZoomControl position="bottomright" />
          <NavMapViewport
            originCoords={analysis.query.originCoords}
            destinationCoords={analysis.query.destinationCoords}
            focusedCheckpoint={focusedCheckpoint}
          />

          {/* Alternative routes */}
          {analysis.routes
            .filter((r) => r.id !== selectedRoute.id)
            .map((route) => (
              <Polyline
                key={route.id}
                positions={route.polyline}
                pathOptions={{
                  color: '#94A3B8',
                  weight: 5,
                  opacity: 0.78,
                }}
                eventHandlers={{
                  click: () => {
                    sim.stopSimulation()
                    onSelectRoute(route.id)
                    setFocusedCheckpoint(null)
                  },
                }}
              />
            ))}

          {/* Selected route casing + active line */}
          <Polyline
            positions={selectedRoute.polyline}
            pathOptions={{
              color: '#1E3A8A',
              weight: 10,
              opacity: 0.22,
            }}
          />
          <Polyline
            positions={selectedRoute.polyline}
            pathOptions={{
              color: sim.isActive ? '#166534' : '#1D4ED8',
              weight: 6.5,
              opacity: 0.96,
            }}
          />

          {/* Optional Weather Risk Segment Overlay */}
          {showWeatherOverlay &&
            selectedRoute.checkpoints.map((cp, idx) => {
              if (idx === selectedRoute.checkpoints.length - 1) return null
              const nextCp = selectedRoute.checkpoints[idx + 1]
              const meta = getRiskMeta(cp.riskLevel)
              return (
                <Polyline
                  key={`wx-${cp.id}`}
                  positions={[
                    [cp.lat, cp.lng],
                    [nextCp.lat, nextCp.lng],
                  ]}
                  pathOptions={{
                    color: meta.color,
                    weight: 3.5,
                    opacity: 0.85,
                  }}
                />
              )
            })}

          {/* Floating Duration & Distance Callouts (hidden during active simulation to keep map clean) */}
          {!sim.isActive &&
            analysis.routes.map((route) => {
              const isSelected = route.id === selectedRoute.id
              const progress =
                route.id === 'route-a' ? 0.42 : route.id === 'route-b' ? 0.56 : 0.68
              const pos = interpolateAlongPolyline(route.polyline, progress)
              return (
                <Marker
                  key={`callout-${route.id}`}
                  position={pos}
                  icon={createRouteCalloutIcon(route, isSelected)}
                  eventHandlers={{
                    click: () => {
                      onSelectRoute(route.id)
                      setFocusedCheckpoint(null)
                    },
                  }}
                />
              )
            })}

          {/* Hazard warning pins */}
          {hazardCheckpoints.map((cp) => (
            <Marker
              key={`haz-${cp.id}`}
              position={[cp.lat, cp.lng]}
              icon={createHazardBadgeIcon(cp.riskLevel)}
            >
              <Popup>
                <div className="p-3 text-xs space-y-1.5">
                  <p className="font-bold text-[#102A43]">{cp.name}</p>
                  <p className="text-[11px] text-slate-500">ETA {cp.arrivalTime}</p>
                  <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-lg p-2">
                    <div>
                      <p className="text-[10px] text-slate-400">Wind</p>
                      <p className="font-bold text-[#102A43]">{cp.windSpeed} mph</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Rain</p>
                      <p className="font-bold text-[#102A43]">{cp.rainfall} in/h</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Snow</p>
                      <p className="font-bold text-[#102A43]">{cp.snowfall} in/hr</p>
                    </div>
                  </div>
                  <RiskBadge level={cp.riskLevel} />
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Low-risk subtle waypoint dots */}
          {selectedRoute.checkpoints
            .filter((cp) => cp.riskLevel === 'Low')
            .map((cp) => (
              <CircleMarker
                key={`low-${cp.id}`}
                center={[cp.lat, cp.lng]}
                radius={4}
                pathOptions={{
                  color: '#FFFFFF',
                  weight: 1.5,
                  fillColor: '#16A34A',
                  fillOpacity: 0.9,
                }}
              >
                <Popup>
                  <div className="p-3 text-xs space-y-1">
                    <p className="font-bold text-[#102A43]">{cp.name}</p>
                    <p className="text-slate-600">
                      Wind {cp.windSpeed} mph • Rain {cp.rainfall} in/h
                    </p>
                    <RiskBadge level={cp.riskLevel} />
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          <Marker position={analysis.query.originCoords} icon={originIcon} />
          <Marker position={analysis.query.destinationCoords} icon={destIcon} />

          {/* Moving Simulation Truck Marker */}
          <SimulationMapLayer sim={sim} />

          {/* Live GPS Driving Layer (no simulation) */}
          <LiveDrivingMapLayer driving={driving} />
        </MapContainer>

        {/* Top Navigation Banner + Bottom Telemetry HUD Pill for Simulation */}
        <SimulationHudOverlays sim={sim} activeRoute={selectedRoute} />

        {/* Live Driving Navigation HUD (Image 2 style, no simulation) */}
        <LiveDrivingHudOverlays
          driving={driving}
          activeRoute={selectedRoute}
          onToggleRoutesOverview={() => driving.stopDriving()}
          onSwitchToSimulation={() => {
            driving.stopDriving()
            sim.startSimulation()
          }}
        />

        {/* Quick Start Simulation Button when not currently simulating or driving */}
        {!sim.isActive && !driving.isDriving && (
          <button
            type="button"
            onClick={() => {
              driving.stopDriving()
              sim.startSimulation()
            }}
            className="absolute top-4 right-4 z-[400] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 text-xs font-bold shadow-lg cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Start Simulation
          </button>
        )}

        {/* Bottom-left Map Layer Toggle */}
        {!driving.isDriving && (
          <button
            type="button"
            onClick={() => setShowWeatherOverlay((prev) => !prev)}
            className="absolute bottom-4 left-4 z-[400] inline-flex items-center gap-2 rounded-xl bg-white/95 hover:bg-white border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-[#102A43] shadow-md cursor-pointer"
          >
            <Layers className="h-4 w-4 text-[#1D4ED8]" />
            {showWeatherOverlay ? 'Layers: Weather' : 'Layers: Standard'}
          </button>
        )}
      </div>
    </div>
  )
}
