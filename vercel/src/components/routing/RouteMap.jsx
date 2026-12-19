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
  CloudSun,
  LocateFixed,
  Maximize2,
  Minimize2,
  Navigation,
  Play,
  Square,
} from 'lucide-react'
import { getRiskMeta } from '../../utils/riskUtils'
import { interpolateAlongPolyline } from '../../utils/routeGeometry'
import { getRadarTileUrl } from '../../services/apiClient'
import RiskBadge from '../common/RiskBadge'
import {
  SimulationHudOverlays,
  SimulationMapLayer,
} from './SimulationOverlays'
import {
  LiveDrivingHudOverlays,
  LiveDrivingMapLayer,
} from './LiveDrivingOverlays'

function createPinIcon(label, bgColor) {
  return L.divIcon({
    className: 'spotter-custom-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${bgColor};color:#ffffff;font-weight:700;font-size:11px;border:3px solid #ffffff;box-shadow:0 4px 10px rgba(16,42,67,0.35);">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  })
}

function createRouteCalloutIcon(route, isSelected) {
  const bg = isSelected ? '#0F172A' : '#FFFFFF'
  const fg = isSelected ? '#FFFFFF' : '#1E293B'
  const border = isSelected ? '#1E293B' : '#CBD5E1'
  const sub = isSelected ? '#CBD5E1' : '#64748B'

  return L.divIcon({
    className: 'spotter-route-callout',
    html: `<div style="display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:8px;background:${bg};color:${fg};border:1.5px solid ${border};box-shadow:0 4px 12px rgba(15,23,42,0.22);white-space:nowrap;font-family:Inter,sans-serif;cursor:pointer;">
      <span style="font-size:11px;font-weight:700;line-height:1.1;">${route.durationFormatted}</span>
      <span style="font-size:10px;font-weight:600;color:${sub};">${route.distanceMiles.toLocaleString()} mi</span>
    </div>`,
    iconSize: [122, 26],
    iconAnchor: [61, 13],
  })
}

function MapViewportController({ originCoords, destinationCoords, focusedCheckpoint, fitTick }) {
  const map = useMap()

  useEffect(() => {
    if (!originCoords || !destinationCoords) return
    const bounds = L.latLngBounds([originCoords, destinationCoords])
    map.fitBounds(bounds, { padding: [55, 55], maxZoom: 7 })
  }, [map, originCoords, destinationCoords, fitTick])

  useEffect(() => {
    if (!focusedCheckpoint) return
    map.flyTo([focusedCheckpoint.lat, focusedCheckpoint.lng], Math.max(map.getZoom(), 7), {
      duration: 0.65,
    })
  }, [map, focusedCheckpoint])

  return null
}

function FitBoundsButton({ originCoords, destinationCoords }) {
  const map = useMap()
  return (
    <button
      type="button"
      onClick={() => {
        if (!originCoords || !destinationCoords) return
        const bounds = L.latLngBounds([originCoords, destinationCoords])
        map.fitBounds(bounds, { padding: [55, 55], maxZoom: 7 })
      }}
      title="Reset corridor view"
      className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-xs font-semibold text-[#102A43] border border-slate-200 shadow-sm cursor-pointer"
    >
      <LocateFixed className="h-3.5 w-3.5 text-[#14B8A6]" />
      Fit Corridor
    </button>
  )
}

export default function RouteMap({
  analysis,
  selectedRouteId,
  onSelectRoute,
  focusedCheckpoint,
  sim,
  driving,
}) {
  const originIcon = useMemo(() => createPinIcon('O', '#102A43'), [])
  const destIcon = useMemo(() => createPinIcon('D', '#14B8A6'), [])
  const [showWeatherCheckpoints, setShowWeatherCheckpoints] = useState(true)
  const [radarLayer, setRadarLayer] = useState('none') // 'none' | 'precipitation_new' | 'wind_new' | 'clouds_new'
  const [isFullMap, setIsFullMap] = useState(false)
  const [fitTick, setFitTick] = useState(0)

  const selectedRoute =
    analysis.routes.find((r) => r.id === selectedRouteId) || analysis.routes[1]

  const center = useMemo(() => {
    const [oLat, oLng] = analysis.query.originCoords
    const [dLat, dLng] = analysis.query.destinationCoords
    return [(oLat + dLat) / 2, (oLng + dLng) / 2]
  }, [analysis.query.originCoords, analysis.query.destinationCoords])

  const isOverlayMode = Boolean(sim?.isActive || driving?.isDriving)

  const handleSelectRoute = (routeId) => {
    sim?.stopSimulation()
    driving?.stopDriving()
    onSelectRoute(routeId)
  }

  const handleToggleSimulation = () => {
    if (!sim) return
    if (sim.isActive) {
      sim.stopSimulation()
      setFitTick((t) => t + 1)
    } else {
      driving?.stopDriving()
      sim.startSimulation()
    }
  }

  const handleStartDriving = () => {
    if (!driving) return
    sim?.stopSimulation()
    driving.startDriving()
  }

  return (
    <div
      className={`rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden ${isFullMap ? 'fixed inset-3 z-[900] flex flex-col shadow-2xl' : ''
        }`}
    >
      {/* Map Header & Route Selector + Start Simulation */}
      <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-white shrink-0">
        <div>
          <h3 className="text-sm font-bold text-[#102A43]">Interactive Weather Corridor Map</h3>
          <p className="text-[11px] text-slate-500">
            Select a route, start live GPS driving, or run playback simulation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {analysis.routes.map((route) => {
              const active = route.id === selectedRoute.id
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => handleSelectRoute(route.id)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${active
                    ? 'bg-[#102A43] text-white border-[#102A43] shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: route.color }}
                  />
                  {route.code}
                  {route.recommended && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#14B8A6]/20 text-[#14B8A6]">
                      Rec
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {sim && (
            <button
              type="button"
              onClick={handleToggleSimulation}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer ${
                sim.isActive
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-[#102A43] hover:bg-[#163A5F] text-white'
              }`}
            >
              {sim.isActive ? (
                <>
                  <Square className="h-3 w-3 fill-current" />
                  Stop Simulation
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current text-[#14B8A6]" />
                  Start Simulation
                </>
              )}
            </button>
          )}

          <select
            value={radarLayer}
            onChange={(e) => setRadarLayer(e.target.value)}
            aria-label="OpenWeatherMap Radar Layer"
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#102A43] outline-none focus:border-[#14B8A6] cursor-pointer"
          >
            <option value="none">Radar: Off</option>
            <option value="precipitation_new">Rain Radar</option>
            <option value="wind_new">Wind Radar</option>
            <option value="clouds_new">Cloud Radar</option>
          </select>
        </div>
      </div>

      {/* Map Canvas */}
      <div className={`relative w-full ${isFullMap ? 'flex-1' : 'h-[490px] sm:h-[560px]'}`}>
        <MapContainer
          center={center}
          zoom={5}
          zoomControl={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {radarLayer !== 'none' && (
            <TileLayer
              url={getRadarTileUrl(radarLayer)}
              opacity={0.68}
              zIndex={350}
            />
          )}
          {!driving?.isDriving && <ZoomControl position="bottomright" />}
          <MapViewportController
            originCoords={analysis.query.originCoords}
            destinationCoords={analysis.query.destinationCoords}
            focusedCheckpoint={focusedCheckpoint}
            fitTick={fitTick}
          />
          {!isOverlayMode && (
            <FitBoundsButton
              originCoords={analysis.query.originCoords}
              destinationCoords={analysis.query.destinationCoords}
            />
          )}

          {/* Non-selected routes rendered underneath */}
          {analysis.routes
            .filter((r) => r.id !== selectedRoute.id)
            .map((route) => (
              <Polyline
                key={route.id}
                positions={route.polyline}
                pathOptions={{
                  color: route.color,
                  weight: 4,
                  opacity: 0.45,
                  dashArray: '7, 7',
                }}
                eventHandlers={{
                  click: () => handleSelectRoute(route.id),
                }}
              />
            ))}

          {/* Selected route outer casing + highlighted polyline */}
          <Polyline
            positions={selectedRoute.polyline}
            pathOptions={{
              color: '#102A43',
              weight: 9,
              opacity: 0.2,
            }}
          />
          <Polyline
            positions={selectedRoute.polyline}
            pathOptions={{
              color: sim?.isActive
                ? '#166534'
                : driving?.isDriving
                ? '#1D4ED8'
                : selectedRoute.color,
              weight: 6,
              opacity: 0.96,
            }}
          />

          {/* Duration & distance callouts on routes when idle */}
          {!isOverlayMode &&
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
                    click: () => handleSelectRoute(route.id),
                  }}
                />
              )
            })}

          {/* Origin & Destination Markers */}
          <Marker position={analysis.query.originCoords} icon={originIcon}>
            <Popup>
              <div className="p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Origin Terminal
                </p>
                <p className="text-xs font-bold text-[#102A43] mt-0.5">
                  {analysis.query.origin}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">{analysis.query.originHub}</p>
              </div>
            </Popup>
          </Marker>

          <Marker position={analysis.query.destinationCoords} icon={destIcon}>
            <Popup>
              <div className="p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#14B8A6]">
                  Destination Terminal
                </p>
                <p className="text-xs font-bold text-[#102A43] mt-0.5">
                  {analysis.query.destination}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {analysis.query.destinationHub}
                </p>
              </div>
            </Popup>
          </Marker>

          {/* Weather Checkpoints along selected route */}
          {showWeatherCheckpoints &&
            selectedRoute.checkpoints.map((cp) => {
              const meta = getRiskMeta(cp.riskLevel)
              const isFocused = focusedCheckpoint?.id === cp.id
              return (
                <CircleMarker
                  key={cp.id}
                  center={[cp.lat, cp.lng]}
                  radius={isFocused ? 10 : 7}
                  pathOptions={{
                    color: '#FFFFFF',
                    weight: isFocused ? 3 : 2,
                    fillColor: meta.color,
                    fillOpacity: 0.95,
                  }}
                >
                  <Popup>
                    <div className="p-3.5 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                        <div>
                          <p className="font-bold text-[#102A43] leading-snug">{cp.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {cp.distanceMiles} mi from origin • ETA {cp.arrivalTime}
                          </p>
                        </div>
                      </div>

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

                      <div className="flex items-center justify-between pt-0.5">
                        <span className="text-[11px] text-slate-500">Risk Classification</span>
                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-bold text-white"
                          style={{ backgroundColor: meta.color }}
                        >
                          {meta.label}
                        </span>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              )
            })}

          {/* Mode A: Live Driving GPS Dot & Hazards (NO simulation) */}
          {driving && <LiveDrivingMapLayer driving={driving} />}

          {/* Mode B: Animated Simulation Truck Marker */}
          {sim && <SimulationMapLayer sim={sim} />}
        </MapContainer>

        {/* Idle Top Floating Route Pill */}
        {!isOverlayMode && (
          <div className="hidden md:flex absolute top-3 left-1/2 -translate-x-1/2 z-[400] items-center gap-2.5 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 shadow-lg px-4 py-1.5 text-xs">
            <span className="font-bold text-[#102A43] whitespace-nowrap">
              {analysis.query.origin.split(',')[0]} → {analysis.query.destination.split(',')[0]}
            </span>
            <span className="text-slate-500 font-medium tabular-nums whitespace-nowrap">
              {selectedRoute.durationFormatted} • {selectedRoute.distanceMiles.toLocaleString()} mi
            </span>
            <RiskBadge level={selectedRoute.riskLevel} />
            {driving && (
              <button
                type="button"
                onClick={handleStartDriving}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                <Navigation className="h-3 w-3" />
                Start Driving
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowWeatherCheckpoints((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${showWeatherCheckpoints
                ? 'bg-slate-100 border-slate-300 text-[#102A43]'
                : 'bg-white border-slate-200 text-slate-500'
                }`}
            >
              <CloudSun className="h-3 w-3 text-[#14B8A6]" />
              Weather
            </button>
            <button
              type="button"
              onClick={() => setIsFullMap((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-[#102A43] cursor-pointer"
            >
              {isFullMap ? (
                <>
                  <Minimize2 className="h-3 w-3" /> Exit Full
                </>
              ) : (
                <>
                  <Maximize2 className="h-3 w-3" /> Full Map
                </>
              )}
            </button>
          </div>
        )}

        {/* Live Driving Navigation HUD (Image 2 style, no simulation) */}
        {driving && (
          <LiveDrivingHudOverlays
            driving={driving}
            activeRoute={selectedRoute}
            onFitCorridor={() => setFitTick((t) => t + 1)}
            onToggleRoutesOverview={() => {
              driving.stopDriving()
              setFitTick((t) => t + 1)
            }}
            onSwitchToSimulation={handleToggleSimulation}
          />
        )}

        {/* Simulation Playback HUD (Image 3 style) */}
        {sim && <SimulationHudOverlays sim={sim} activeRoute={selectedRoute} />}

        {/* Floating Risk Legend when idle */}
        {!isOverlayMode && (
          <div className="hidden sm:flex items-center gap-3 absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl px-3.5 py-2 shadow-sm text-[11px]">
            <span className="font-semibold text-[#102A43]">Checkpoint Risk:</span>
            {['Low', 'Moderate', 'High', 'Severe', 'No Travel'].map((lvl) => {
              const m = getRiskMeta(lvl)
              return (
                <span key={lvl} className="inline-flex items-center gap-1 text-slate-600 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                  {lvl}
                </span>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
