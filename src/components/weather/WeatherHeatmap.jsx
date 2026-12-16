import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
} from 'react-leaflet'
import { getRiskMeta } from '../../utils/riskUtils'

function createTerminalPin(label, color) {
  return L.divIcon({
    className: 'spotter-weather-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${color};color:#fff;font-weight:700;font-size:11px;border:2.5px solid #fff;box-shadow:0 3px 8px rgba(16,42,67,0.35);">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  })
}

function FitCorridorBounds({ originCoords, destinationCoords }) {
  const map = useMap()
  useEffect(() => {
    if (!originCoords || !destinationCoords) return
    const bounds = L.latLngBounds([originCoords, destinationCoords])
    map.fitBounds(bounds, { padding: [55, 55], maxZoom: 7 })
  }, [map, originCoords, destinationCoords])
  return null
}

export default function WeatherHeatmap({
  analysis,
  snapshot,
  selectedRouteId,
  onSelectRoute,
}) {
  const originIcon = useMemo(() => createTerminalPin('O', '#102A43'), [])
  const destIcon = useMemo(() => createTerminalPin('D', '#14B8A6'), [])

  const activeRoute =
    analysis.routes.find((r) => r.id === selectedRouteId) ||
    analysis.routes.find((r) => r.id === analysis.recommendedRouteId) ||
    analysis.routes[0]

  const center = useMemo(() => {
    const [oLat, oLng] = analysis.query.originCoords
    const [dLat, dLng] = analysis.query.destinationCoords
    return [(oLat + dLat) / 2, (oLng + dLng) / 2]
  }, [analysis.query.originCoords, analysis.query.destinationCoords])

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#102A43]">
            Corridor Weather Intensity Heatmap — {activeRoute.title}
          </h3>
          <p className="text-[11px] text-slate-500">
            {analysis.query.origin} → {analysis.query.destination} • Forecast +{snapshot.forecastHour}h • Click any route line or zone to inspect
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onSelectRoute && (
            <div className="flex flex-wrap items-center gap-1.5">
              {analysis.routes.map((r) => {
                const active = r.id === activeRoute.id
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onSelectRoute(r.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#102A43] text-white border-[#102A43]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: r.color }}
                    />
                    {r.code}
                  </button>
                )
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {['Low', 'Moderate', 'High', 'Severe', 'No Travel'].map((lvl) => {
              const meta = getRiskMeta(lvl)
              return (
                <span key={lvl} className="inline-flex items-center gap-1 font-medium text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: meta.color }} />
                  {lvl}
                </span>
              )
            })}
          </div>
        </div>
      </div>

      <div className="h-[440px] sm:h-[490px] w-full relative">
        <MapContainer center={center} zoom={5} zoomControl={false} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ZoomControl position="bottomright" />
          <FitCorridorBounds
            originCoords={analysis.query.originCoords}
            destinationCoords={analysis.query.destinationCoords}
          />

          {/* Non-selected routes rendered subtly so users can click to switch on the map */}
          {analysis.routes
            .filter((r) => r.id !== activeRoute.id)
            .map((route) => (
              <Polyline
                key={route.id}
                positions={route.polyline}
                pathOptions={{
                  color: route.color,
                  weight: 4,
                  opacity: 0.4,
                  dashArray: '7, 7',
                }}
                eventHandlers={
                  onSelectRoute
                    ? {
                        click: () => onSelectRoute(route.id),
                      }
                    : undefined
                }
              />
            ))}

          {/* Soft heat corridor aura for selected route */}
          {snapshot.segments.map((seg) => {
            const meta = getRiskMeta(seg.riskLevel)
            return (
              <Circle
                key={`${seg.id}-aura`}
                center={seg.midpoint}
                radius={32000 + seg.intensity * 26000}
                pathOptions={{
                  color: 'transparent',
                  fillColor: meta.color,
                  fillOpacity: 0.22,
                }}
              />
            )
          })}

          {/* Colored corridor polyline segments for selected route */}
          {snapshot.segments.map((seg) => {
            const meta = getRiskMeta(seg.riskLevel)
            return (
              <Polyline
                key={seg.id}
                positions={seg.positions}
                pathOptions={{
                  color: meta.color,
                  weight: 7,
                  opacity: 0.94,
                }}
              >
                <Popup>
                  <div className="p-3 text-xs space-y-1.5">
                    <p className="font-bold text-[#102A43]">
                      {activeRoute.code} • Milepost ~{seg.mileMarker}
                    </p>
                    <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-lg p-2">
                      <div>
                        <p className="text-[10px] text-slate-400">Wind</p>
                        <p className="font-bold text-[#102A43]">{seg.windSpeed} mph</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400">Rain</p>
                        <p className="font-bold text-[#102A43]">{seg.rainfall} in/h</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400">Snow</p>
                        <p className="font-bold text-[#102A43]">{seg.snowfall} in/h</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-500">Hazard Level</span>
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-bold text-white"
                        style={{ backgroundColor: meta.color }}
                      >
                        {meta.label}
                      </span>
                    </div>
                  </div>
                </Popup>
              </Polyline>
            )
          })}

          {/* Interactive segment center markers */}
          {snapshot.segments
            .filter((_, idx) => idx % 2 === 0)
            .map((seg) => {
              const meta = getRiskMeta(seg.riskLevel)
              return (
                <CircleMarker
                  key={`${seg.id}-dot`}
                  center={seg.midpoint}
                  radius={5}
                  pathOptions={{
                    color: '#FFFFFF',
                    weight: 1.5,
                    fillColor: meta.color,
                    fillOpacity: 1,
                  }}
                >
                  <Popup>
                    <div className="p-3 text-xs space-y-1.5">
                      <p className="font-bold text-[#102A43]">
                        {activeRoute.code} • Milepost ~{seg.mileMarker}
                      </p>
                      <p className="text-slate-600">
                        Wind: <strong>{seg.windSpeed} mph</strong> • Rain:{' '}
                        <strong>{seg.rainfall} in/h</strong> • Snow:{' '}
                        <strong>{seg.snowfall} in/h</strong>
                      </p>
                      <p className="font-semibold" style={{ color: meta.color }}>
                        {meta.label}
                      </p>
                    </div>
                  </Popup>
                </CircleMarker>
              )
            })}

          <Marker position={analysis.query.originCoords} icon={originIcon} />
          <Marker position={analysis.query.destinationCoords} icon={destIcon} />
        </MapContainer>
      </div>
    </div>
  )
}
