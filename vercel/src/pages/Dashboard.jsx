import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Compass, Radio, ShieldCheck } from 'lucide-react'
import StatCard from '../components/dashboard/StatCard'
import WeatherCard from '../components/dashboard/WeatherCard'
import RecentRoutes from '../components/dashboard/RecentRoutes'
import RiskDistributionChart from '../components/charts/RiskDistributionChart'
import { DASHBOARD_KPIS, RECENT_ROUTE_ACTIVITY } from '../data/mockRoutes'
import { DASHBOARD_WEATHER_METRICS, RISK_DISTRIBUTION_DATA } from '../data/mockWeather'
import { fetchWeatherOverviewApi } from '../services/apiClient'
import { useSpotter } from '../hooks/useSpotter'

export default function Dashboard() {
  const navigate = useNavigate()
  const { currentAnalysis } = useSpotter()
  const [weatherMetrics, setWeatherMetrics] = useState(DASHBOARD_WEATHER_METRICS)
  const [weatherSource, setWeatherSource] = useState({ location: 'Freight Corridor', provider: 'mock' })

  useEffect(() => {
    let active = true
    const [lat, lng] = currentAnalysis?.query?.originCoords || [11.0168, 76.9558]
    const label = currentAnalysis?.query?.origin || 'Coimbatore, TN'

    fetchWeatherOverviewApi({ lat, lng, label })
      .then((res) => {
        if (!active || !Array.isArray(res?.metrics)) return
        setWeatherMetrics(res.metrics)
        setWeatherSource({
          location: res.location || label,
          provider: res.provider || 'live',
        })
      })
      .catch(() => {
        // Retain default metrics if backend is unreachable
      })

    return () => {
      active = false
    }
  }, [currentAnalysis?.query?.originCoords, currentAnalysis?.query?.origin])

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Welcome Banner */}
      <section className="rounded-2xl bg-[#102A43] text-white p-6 sm:p-7 shadow-sm border border-[#1E3A5F] flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-teal-200">
            <ShieldCheck className="h-3.5 w-3.5 text-[#14B8A6]" />
            Spotter Freight Weather Intelligence • Active
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Good morning, Welcome to Spotter
          </h2>
          <p className="text-sm text-slate-300 max-w-xl">
            Monitor weather conditions and plan safer truck journeys.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/weather-intelligence')}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-3 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            Weather Radar
          </button>
          <button
            type="button"
            onClick={() => navigate('/plan-route')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#14B8A6] hover:bg-[#0D9488] px-5 py-3 text-sm font-semibold text-[#102A43] hover:text-white shadow-sm transition-all cursor-pointer"
          >
            <Compass className="h-4 w-4" />
            Plan New Route
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {DASHBOARD_KPIS.map((stat) => (
          <StatCard key={stat.id} stat={stat} />
        ))}
      </section>

      {/* Weather Overview + Risk Distribution Chart */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#102A43]">Weather Overview</h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-[10px] font-semibold text-[#0D9488]">
                  <Radio className="h-2.5 w-2.5" />
                  {weatherSource.provider === 'openweathermap-live'
                    ? 'OpenWeather Live'
                    : weatherSource.provider === 'open-meteo-live'
                    ? 'Live Telemetry'
                    : 'Corridor Snapshot'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Live telemetry near {weatherSource.location}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/weather-intelligence')}
              className="text-xs font-semibold text-[#14B8A6] hover:text-[#0D9488] cursor-pointer shrink-0"
            >
              Open Heatmap →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            {weatherMetrics.map((metric) => (
              <WeatherCard key={metric.id} metric={metric} />
            ))}
          </div>
        </div>

        <div className="xl:col-span-7">
          <RiskDistributionChart data={RISK_DISTRIBUTION_DATA} />
        </div>
      </section>

      {/* Recent Route Activity */}
      <section>
        <RecentRoutes routes={RECENT_ROUTE_ACTIVITY} />
      </section>
    </motion.div>
  )
}
