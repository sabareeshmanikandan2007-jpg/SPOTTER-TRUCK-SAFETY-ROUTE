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
  Clock,
  Layers,
  Link2,
  MapPin,
  Navigation,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react'
import RiskBadge from '../common/RiskBadge'
import { getRiskMeta } from '../../utils/riskUtils'
import { interpolateAlongPolyline } from '../../utils/routeGeometry'
import { FREIGHT_LOCATIONS } from '../../data/mockLocations'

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

export default function DriverNavigationView({
  analysis,
  selectedRouteId,
  onSelectRoute,
  onBackToComparison,
  onReanalyzeCorridor,
  onNotify,
}) {
  const [originInput, setOriginInput] = useState(analysis.query.origin)
  const [destInput, setDestInput] = useState(analysis.query.destination)
  const [showDetails, setShowDetails] = useState(true)
  const [showWeatherOverlay, setShowWeatherOverlay] = useState(true)
  const [focusedCheckpoint, setFocusedCheckpoint] = useState(null)
  const [copied, setCopied] = useState(false)

  const selectedRoute =
    analysis.routes.find((r) => r.id === selectedRouteId) ||
    analysis.routes.find((r) => r.recommended) ||
    analysis.routes[1]

  const otherRoutes = analysis.routes.filter((r) => r.id !== selectedRoute.id)

  const originIcon = useMemo(() => createOriginPin(), [])
  const destIcon = useMemo(() => createDestinationPin(), [])

  const center = useMemo(() => {
    const [oLat, oLng] = analysis.query.originCoords
    const [dLat, dLng] = analysis.query.destinationCoords
    return [(oLat + dLat) / 2, (oLng + dLng) / 2]
  }, [analysis.query.originCoords, analysis.query.destinationCoords])

  const hazardCheckpoints = useMemo(
    () =>
      selectedRoute.checkpoints.filter(
        (cp) => cp.riskLevel !== 'Low'
      ),
    [selectedRoute.checkpoints]
  )

  const handleSwap = () => {
    const nextOrigin = destInput
    const nextDest = originInput
    setOriginInput(nextOrigin)
    setDestInput(nextDest)
    onReanalyzeCorridor?.({
      origin: nextOrigin,
      destination: nextDest,
    })
  }

  const handleApplyRoute = (e) => {
    e.preventDefault()
    if (!originInput.trim() || !destInput.trim()) return
    if (originInput.trim().toLowerCase() === destInput.trim().toLowerCase()) return
    onReanalyzeCorridor?.({
      origin: originInput.trim(),
      destination: destInput.trim(),
    })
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

  const handleSendToPhone = () => {
    onNotify?.(
      `Dispatched ${selectedRoute.code} (${selectedRoute.durationFormatted}) to driver cab unit.`
    )
  }

  const handlePreviewRoute = () => {
    setShowDetails(true)
    if (selectedRoute.checkpoints.length > 0) {
      const midIdx = Math.floor(selectedRoute.checkpoints.length / 2)
      setFocusedCheckpoint(selectedRoute.checkpoints[midIdx])
    }
    onNotify?.(`Previewing ${selectedRoute.title} checkpoints on map.`)
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden flex flex-col lg:flex-row min-h-[680px]">
      {/* LEFT PANEL: Google-Maps-Inspired Truck Owner Directions Panel */}
      <aside className="w-full lg:w-[400px] xl:w-[430px] border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col bg-white shrink-0 max-h-[760px]">
        {/* Top Back & Mode Header */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
          <button
            type="button"
            onClick={onBackToComparison}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102A43] hover:text-[#14B8A6] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Comparison & Weather
          </button>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] text-[11px] font-bold">
            <Truck className="h-3 w-3" />
            Truck Navigation
          </span>
        </div>

        {/* Origin & Destination Inputs + Swap */}
        <form onSubmit={handleApplyRoute} className="p-4 border-b border-slate-100 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2.5 rounded-lg border border-slate-300 focus-within:border-[#1D4ED8] px-3 py-2 bg-white">
                <span className="h-3 w-3 rounded-full border-2 border-[#102A43] shrink-0" />
                <input
                  type="text"
                  list="spotter-hubs-list"
                  value={originInput}
                  onChange={(e) => setOriginInput(e.target.value)}
                  placeholder="Starting city or freight hub"
                  className="w-full text-xs font-medium text-[#172B4D] outline-none bg-transparent"
                />
              </div>

              <div className="flex items-center gap-2.5 rounded-lg border border-slate-300 focus-within:border-[#1D4ED8] px-3 py-2 bg-white">
                <MapPin className="h-3.5 w-3.5 text-red-600 shrink-0" />
                <input
                  type="text"
                  list="spotter-hubs-list"
                  value={destInput}
                  onChange={(e) => setDestInput(e.target.value)}
                  placeholder="Destination city or freight hub"
                  className="w-full text-xs font-medium text-[#172B4D] outline-none bg-transparent"
                />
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

          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1 font-medium">
              <Clock className="h-3 w-3 text-slate-400" />
              Leave {analysis.query.departureDate} • {analysis.query.departureTime}
            </span>
            <button
              type="submit"
              className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
            >
              Update Route
            </button>
          </div>
        </form>

        {/* Send to Phone & Copy Link Row */}
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={handleSendToPhone}
            className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E] hover:text-[#115E59] cursor-pointer"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Send directions to driver
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E] hover:text-[#115E59] cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>

        {/* Scrollable Route Summary + Alternatives + Checkpoint Steps */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {/* Active Selected Route Block (3rd image blue-accent left bar) */}
          <div className="p-4 border-l-4 border-[#1D4ED8] bg-blue-50/35 space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Truck className="h-4 w-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-xs font-bold text-[#102A43]">
                      via {selectedRoute.corridorName}
                    </h3>
                    {selectedRoute.recommended && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        <ShieldCheck className="h-3 w-3" /> Safest
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {selectedRoute.title} • Avg Risk {selectedRoute.avgRiskScore}/100
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-sm font-bold text-[#0F766E] tabular-nums">
                  {selectedRoute.durationFormatted}
                </p>
                <p className="text-[11px] font-medium text-slate-500 tabular-nums">
                  {selectedRoute.distanceMiles.toLocaleString()} miles
                </p>
              </div>
            </div>

            {/* Advisories */}
            <div className="pl-6 space-y-1 text-[11px] text-slate-600">
              <p className="flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span>
                  {selectedRoute.severeMiles + (selectedRoute.noTravelMiles || 0)} severe weather
                  miles • {selectedRoute.highMiles} high-risk miles
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span>
                  Load weight profile: {Number(analysis.query.loadWeight).toLocaleString()} lb
                </span>
              </p>
            </div>

            <div className="pl-6 flex items-center gap-4 pt-1 text-xs font-semibold text-[#1D4ED8]">
              <button
                type="button"
                onClick={() => setShowDetails((v) => !v)}
                className="hover:underline cursor-pointer"
              >
                {showDetails ? 'Hide Details' : 'Details'}
              </button>
              <button
                type="button"
                onClick={handlePreviewRoute}
                className="hover:underline cursor-pointer"
              >
                Preview Route
              </button>
            </div>
          </div>

          {/* Alternative Routes (Clickable to switch map immediately) */}
          {otherRoutes.map((route) => (
            <button
              key={route.id}
              type="button"
              onClick={() => {
                onSelectRoute(route.id)
                setFocusedCheckpoint(null)
              }}
              className="w-full text-left p-4 hover:bg-slate-50 transition-colors flex items-start justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Navigation className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#102A43] truncate">{route.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {route.corridorName}
                  </p>
                  <div className="mt-1.5">
                    <RiskBadge level={route.riskLevel} />
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-xs font-bold text-[#102A43] tabular-nums">
                  {route.durationFormatted}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {route.distanceMiles.toLocaleString()} mi
                </p>
              </div>
            </button>
          ))}

          {/* Turn-by-Turn & Weather Checkpoints */}
          {showDetails && (
            <div className="p-4 space-y-3 bg-slate-50/50">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Corridor Checkpoints ({selectedRoute.checkpoints.length})
              </p>
              <div className="space-y-2">
                {selectedRoute.checkpoints.map((cp, idx) => {
                  const isFocused = focusedCheckpoint?.id === cp.id
                  return (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => setFocusedCheckpoint(cp)}
                      className={`w-full text-left rounded-xl border px-3 py-2.5 transition-all cursor-pointer ${
                        isFocused
                          ? 'bg-blue-50 border-[#1D4ED8]/40'
                          : 'bg-white border-slate-200/80 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#102A43] truncate">
                          {idx + 1}. {cp.shortName}
                        </span>
                        <RiskBadge level={cp.riskLevel} />
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          MP {cp.distanceMiles} • {cp.arrivalTime}
                        </span>
                        <span>
                          {cp.windSpeed} mph • {cp.rainfall} in/h
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* RIGHT PANEL: Full-Height Interactive Map (Google Maps Style) */}
      <div className="flex-1 relative min-h-[520px] lg:min-h-[680px]">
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

          {/* Alternative routes in muted gray-blue */}
          {otherRoutes.map((route) => (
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
                  onSelectRoute(route.id)
                  setFocusedCheckpoint(null)
                },
              }}
            />
          ))}

          {/* Selected route casing + vivid blue path */}
          <Polyline
            positions={selectedRoute.polyline}
            pathOptions={{
              color: '#1E3A8A',
              weight: 10,
              opacity: 0.25,
            }}
          />
          <Polyline
            positions={selectedRoute.polyline}
            pathOptions={{
              color: '#1D4ED8',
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

          {/* Floating Duration & Distance Callout Pills on Map (Image 3 style) */}
          {analysis.routes.map((route) => {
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

          {/* Hazard warning pins along active route */}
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
                      <p className="font-bold text-[#102A43]">{cp.snowfall} in/h</p>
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
        </MapContainer>

        {/* Bottom-left Map Layer Toggle (Google Maps Layers button style) */}
        <button
          type="button"
          onClick={() => setShowWeatherOverlay((prev) => !prev)}
          className="absolute bottom-4 left-4 z-[400] inline-flex items-center gap-2 rounded-xl bg-white/95 hover:bg-white border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-[#102A43] shadow-md cursor-pointer"
        >
          <Layers className="h-4 w-4 text-[#1D4ED8]" />
          {showWeatherOverlay ? 'Weather Layer: ON' : 'Weather Layer: OFF'}
        </button>
      </div>
    </div>
  )
}
