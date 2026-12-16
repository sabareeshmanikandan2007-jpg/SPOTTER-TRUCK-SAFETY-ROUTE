import { useMemo, useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  CloudRain,
  MapPin,
  Navigation,
  ShieldCheck,
  Snowflake,
  Truck,
  Wind,
} from 'lucide-react'
import RiskBadge from '../common/RiskBadge'
import WeatherHeatmap from '../weather/WeatherHeatmap'
import ForecastSlider from '../weather/ForecastSlider'
import { buildForecastSnapshot } from '../../data/mockWeather'

function ComparisonTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null
  return (
    <div className="rounded-lg bg-[#102A43] text-white px-3.5 py-2.5 shadow-lg text-xs border border-white/10 space-y-1">
      <p className="font-bold text-white">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-200">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.name}:
          </span>
          <span className="font-semibold tabular-nums">{entry.value} mi</span>
        </div>
      ))}
    </div>
  )
}

export default function RouteComparisonPanel({
  analysis,
  selectedRouteId,
  onSelectRoute,
  onOpenDriverNav,
}) {
  const [forecastHour, setForecastHour] = useState(6)
  const routes = analysis.routes

  const activeRoute =
    routes.find((r) => r.id === selectedRouteId) ||
    routes.find((r) => r.recommended) ||
    routes[1]

  const snapshot = useMemo(
    () => buildForecastSnapshot(analysis, forecastHour, activeRoute.id),
    [analysis, forecastHour, activeRoute.id]
  )

  const chartData = routes.map((r) => ({
    name: r.code,
    'Low Risk': r.lowMiles,
    'Moderate Risk': r.moderateMiles,
    'High Risk': r.highMiles,
    'Severe / No Travel': r.severeMiles + (r.noTravelMiles || 0),
  }))

  const fastest = [...routes].sort((a, b) => a.estimatedHours - b.estimatedHours)[0] || routes[0]
  const safest = routes.find((r) => r.recommended) || routes[1] || routes[0]
  const severeSaved = Math.max(
    0,
    fastest.severeMiles + (fastest.noTravelMiles || 0) - (safest.severeMiles + (safest.noTravelMiles || 0))
  )
  const riskReductionPct = fastest.avgRiskScore
    ? Math.max(0, Math.round(((fastest.avgRiskScore - safest.avgRiskScore) / fastest.avgRiskScore) * 100))
    : 0

  const handleCardClick = (route) => {
    onSelectRoute?.(route.id)
    // When a truck owner clicks the Safest Route card, launch the Google-Maps-style Driver Navigation View
    if (route.recommended && onOpenDriverNav) {
      onOpenDriverNav(route.id)
    }
  }

  return (
    <div className="space-y-6">
      {/* Safety Decision Rationale Banner */}
      <div className="rounded-2xl bg-[#102A43] text-white p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#14B8A6]/20 border border-[#14B8A6]/40 text-[#5EEAD4] text-[11px] font-bold">
            <ShieldCheck className="h-3.5 w-3.5" />
            Why {safest.title} is Recommended
          </div>
          <h2 className="text-lg font-bold">
            {analysis.query.origin} → {analysis.query.destination}
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Selecting <span className="font-semibold text-white">{safest.code}</span> reduces average
            weather risk by <span className="font-bold text-[#5EEAD4]">{riskReductionPct}%</span> and
            eliminates <span className="font-bold text-[#5EEAD4]">{severeSaved} severe weather miles</span>{' '}
            compared to the fastest direct corridor ({fastest.code}), while keeping load stability
            within safe crosswind tolerances for{' '}
            <span className="font-semibold text-white">
              {Number(analysis.query.loadWeight).toLocaleString()} lb
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2 text-center">
              <p className="text-[10px] uppercase tracking-wider text-slate-300">Risk Drop</p>
              <p className="text-base font-bold text-[#5EEAD4] tabular-nums">-{riskReductionPct}%</p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2 text-center">
              <p className="text-[10px] uppercase tracking-wider text-slate-300">Severe Avoided</p>
              <p className="text-base font-bold text-white tabular-nums">{severeSaved} mi</p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2 text-center">
              <p className="text-[10px] uppercase tracking-wider text-slate-300">Safest Avg</p>
              <p className="text-base font-bold text-white tabular-nums">{safest.avgRiskScore}/100</p>
            </div>
          </div>

          {onOpenDriverNav && (
            <button
              type="button"
              onClick={() => onOpenDriverNav(safest.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#14B8A6] hover:bg-[#0D9488] text-[#102A43] hover:text-white font-bold text-xs px-4 py-3 shadow-sm transition-all cursor-pointer"
            >
              <Truck className="h-4 w-4" />
              Drive Safest Route →
            </button>
          )}
        </div>
      </div>

      {/* Side-by-side Route Comparison Cards (Clicking any route updates the live Map & Weather below; clicking Safest opens Driver View) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {routes.map((route) => {
          const isSelected = activeRoute.id === route.id
          return (
            <div
              key={route.id}
              onClick={() => handleCardClick(route)}
              className={`rounded-2xl bg-white p-5 transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'border-2 border-[#14B8A6] ring-4 ring-[#14B8A6]/10 shadow-md'
                  : route.recommended
                  ? 'border border-[#14B8A6]/45 shadow-sm hover:shadow-md'
                  : 'border border-slate-200 shadow-xs hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: route.color }}
                      />
                      <h3 className="text-sm font-bold text-[#102A43]">{route.title}</h3>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 pl-5">{route.corridorName}</p>
                  </div>
                  {route.recommended ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-teal-50 text-[#0D9488] border border-teal-200 text-[11px] font-bold">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Recommended
                    </span>
                  ) : (
                    <RiskBadge level={route.riskLevel} />
                  )}
                </div>

                <dl className="mt-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-1">
                    <dt className="text-slate-500 flex items-center gap-1.5">
                      <Navigation className="h-3.5 w-3.5 text-slate-400" /> Distance
                    </dt>
                    <dd className="font-bold text-[#102A43] tabular-nums">
                      {route.distanceMiles.toLocaleString()} mi
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <dt className="text-slate-500 flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" /> Estimated Duration
                    </dt>
                    <dd className="font-bold text-[#102A43] tabular-nums">
                      {route.durationFormatted}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <dt className="text-slate-500">Average Risk Score</dt>
                    <dd className="font-bold text-[#102A43] tabular-nums">
                      {route.avgRiskScore} / 100
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <dt className="text-slate-500 flex items-center gap-1.5">
                      <AlertOctagon className="h-3.5 w-3.5 text-red-500" /> Severe Weather Miles
                    </dt>
                    <dd className="font-bold text-red-700 tabular-nums">
                      {route.severeMiles + (route.noTravelMiles || 0)} mi
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <dt className="text-slate-500">High-Risk Miles</dt>
                    <dd className="font-bold text-orange-600 tabular-nums">{route.highMiles} mi</dd>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <dt className="text-slate-500 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" /> Weather Checkpoints
                    </dt>
                    <dd className="font-bold text-[#102A43] tabular-nums">
                      {route.checkpointCount} pts
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                {route.recommended && onOpenDriverNav ? (
                  <>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0D9488]">
                      <Truck className="h-3.5 w-3.5" />
                      Click to Open Driver View
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelectRoute?.(route.id)
                      }}
                      className="text-[11px] font-semibold text-slate-500 hover:text-[#102A43] underline cursor-pointer"
                    >
                      Heatmap only
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-[11px] text-slate-500">
                      {isSelected ? 'Displayed on Map below' : 'Click to view on map'}
                    </span>
                    {onOpenDriverNav && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectRoute?.(route.id)
                          onOpenDriverNav(route.id)
                        }}
                        className="text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Driver View →
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* COMBINED WEATHER INTELLIGENCE: Interactive Map + 48h Forecast Slider + Weather Summary */}
      <div className="space-y-4">
        <ForecastSlider
          forecastHour={forecastHour}
          onChangeHour={setForecastHour}
          departureDate={analysis.query.departureDate}
          departureTime={analysis.query.departureTime}
        />

        <WeatherHeatmap
          analysis={analysis}
          snapshot={snapshot}
          selectedRouteId={activeRoute.id}
          onSelectRoute={onSelectRoute}
        />

        {/* Dynamic Weather Conditions Summary & Alerts for the Selected Route */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Wind Conditions</span>
                <Wind className="h-4 w-4 text-sky-600" />
              </div>
              <p className="text-2xl font-bold text-[#102A43] mt-2 tabular-nums">
                {snapshot.summary.maxWind} mph
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {activeRoute.code} peak gust • Avg {snapshot.summary.avgWind} mph
              </p>
            </div>

            <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Rainfall Intensity</span>
                <CloudRain className="h-4 w-4 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-[#102A43] mt-2 tabular-nums">
                {snapshot.summary.maxRain} in/hr
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Peak convective precipitation rate
              </p>
            </div>

            <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Snowfall Intensity</span>
                <Snowflake className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-[#102A43] mt-2 tabular-nums">
                {snapshot.summary.maxSnow} in/hr
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Surface accumulation & traction impact
              </p>
            </div>

            <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Affected Segments</span>
                <Navigation className="h-4 w-4 text-orange-600" />
              </div>
              <p className="text-2xl font-bold text-[#102A43] mt-2 tabular-nums">
                {snapshot.summary.affectedCount} zones
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                High, Severe, or No Travel at +{forecastHour}h
              </p>
            </div>
          </div>

          <div className="xl:col-span-7 rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <h3 className="text-sm font-bold text-[#102A43]">
                  Weather Alerts for {activeRoute.code} (+{forecastHour}h)
                </h3>
              </div>
            </div>

            <div className="space-y-2.5">
              {snapshot.summary.alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-bold text-[#102A43]">{alert.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{alert.detail}</p>
                  </div>
                  <RiskBadge level={alert.severity} />
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Elevated-Risk Corridor Segments ({activeRoute.code})
              </p>
              {snapshot.summary.affectedSegments.length === 0 ? (
                <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  All {activeRoute.code} segments are Low or Moderate risk during the +{forecastHour}h forecast window.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {snapshot.summary.affectedSegments.map((seg) => (
                    <div
                      key={seg.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    >
                      <span className="font-semibold text-[#102A43]">MP ~{seg.mileMarker}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-600">{seg.windSpeed} mph</span>
                      <RiskBadge level={seg.riskLevel} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Stacked Bar Chart */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-[#102A43]">
              Corridor Mileage by Weather Risk Classification
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Stacked comparison of safe vs hazardous miles across Route A, Route B, and Route C
            </p>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="name"
                tick={{ fill: '#102A43', fontSize: 12, fontWeight: 600 }}
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#64748B', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                unit=" mi"
              />
              <Tooltip content={<ComparisonTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
              <Bar dataKey="Low Risk" stackId="miles" fill="#16A34A" radius={[0, 0, 0, 0]} maxBarSize={68} />
              <Bar dataKey="Moderate Risk" stackId="miles" fill="#CA8A04" maxBarSize={68} />
              <Bar dataKey="High Risk" stackId="miles" fill="#EA580C" maxBarSize={68} />
              <Bar
                dataKey="Severe / No Travel"
                stackId="miles"
                fill="#DC2626"
                radius={[6, 6, 0, 0]}
                maxBarSize={68}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
