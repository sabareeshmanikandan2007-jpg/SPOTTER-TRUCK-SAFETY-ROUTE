import { useEffect, useMemo } from 'react'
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
import { LocateFixed } from 'lucide-react'
import { getRiskMeta } from '../../utils/riskUtils'

function createPinIcon(label, bgColor) {
  return L.divIcon({
    className: 'spotter-custom-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${bgColor};color:#ffffff;font-weight:700;font-size:11px;border:3px solid #ffffff;box-shadow:0 4px 10px rgba(16,42,67,0.35);">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  })
}

function MapViewportController({ originCoords, destinationCoords, focusedCheckpoint }) {
  const map = useMap()

  useEffect(() => {
    if (!originCoords || !destinationCoords) return
    const bounds = L.latLngBounds([originCoords, destinationCoords])
    map.fitBounds(bounds, { padding: [55, 55], maxZoom: 7 })
  }, [map, originCoords, destinationCoords])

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
}) {
  const originIcon = useMemo(() => createPinIcon('O', '#102A43'), [])
  const destIcon = useMemo(() => createPinIcon('D', '#14B8A6'), [])

  const selectedRoute =
    analysis.routes.find((r) => r.id === selectedRouteId) || analysis.routes[1]

  const center = useMemo(() => {
    const [oLat, oLng] = analysis.query.originCoords
    const [dLat, dLng] = analysis.query.destinationCoords
    return [(oLat + dLat) / 2, (oLng + dLng) / 2]
  }, [analysis.query.originCoords, analysis.query.destinationCoords])

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
      {/* Map Header & Route Selector */}
      <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div>
          <h3 className="text-sm font-bold text-[#102A43]">Interactive Weather Corridor Map</h3>
          <p className="text-[11px] text-slate-500">
            Select a route line or click any checkpoint marker to inspect weather telemetry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {analysis.routes.map((route) => {
            const active = route.id === selectedRoute.id
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => onSelectRoute(route.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  active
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
      </div>

      {/* Map Canvas */}
      <div className="relative h-[430px] sm:h-[500px] w-full">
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
          <ZoomControl position="bottomright" />
          <MapViewportController
            originCoords={analysis.query.originCoords}
            destinationCoords={analysis.query.destinationCoords}
            focusedCheckpoint={focusedCheckpoint}
          />
          <FitBoundsButton
            originCoords={analysis.query.originCoords}
            destinationCoords={analysis.query.destinationCoords}
          />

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
                  click: () => onSelectRoute(route.id),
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
              color: selectedRoute.color,
              weight: 5.5,
              opacity: 0.96,
            }}
          />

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
          {selectedRoute.checkpoints.map((cp) => {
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
        </MapContainer>

        {/* Floating Risk Legend */}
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
      </div>
    </div>
  )
}
