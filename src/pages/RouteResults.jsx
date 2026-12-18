import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  CloudRainWind,
  Edit3,
  GitCompareArrows,
  ShieldCheck,
} from 'lucide-react'
import RouteCard from '../components/routing/RouteCard'
import RouteMap from '../components/routing/RouteMap'
import CheckpointTable from '../components/routing/CheckpointTable'
import { useSpotter } from '../hooks/useSpotter'
import { useRouteSimulation } from '../hooks/useRouteSimulation'
import { useLiveDriving } from '../hooks/useLiveDriving'
import { formatWeight } from '../utils/riskUtils'

export default function RouteResults() {
  const navigate = useNavigate()
  const { currentAnalysis, selectedRouteId, setSelectedRouteId, selectedRoute } = useSpotter()
  const [focusedCheckpoint, setFocusedCheckpoint] = useState(null)
  const mapSectionRef = useRef(null)

  const sim = useRouteSimulation(selectedRoute)
  const driving = useLiveDriving(selectedRoute, currentAnalysis.query.originCoords)

  const recommended =
    currentAnalysis.routes.find((r) => r.id === currentAnalysis.recommendedRouteId) ||
    currentAnalysis.routes[1]

  const severeMilesTotal = recommended.severeMiles + (recommended.noTravelMiles || 0)

  const handleStartDriving = (routeId) => {
    setSelectedRouteId(routeId)
    setFocusedCheckpoint(null)
    sim.stopSimulation()
    driving.startDriving()
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* A. Route Recommendation Banner */}
      <section className="rounded-2xl bg-[#102A43] text-white p-5 sm:p-6 shadow-sm border border-[#1E3A5F]">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#14B8A6] text-[#102A43] text-xs font-bold">
                <ShieldCheck className="h-3.5 w-3.5" />
                Recommended Route: {recommended.code}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-medium text-slate-200">
                Load: {formatWeight(currentAnalysis.query.loadWeight)} •{' '}
                {currentAnalysis.query.samplingInterval} mi sampling
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              {currentAnalysis.query.origin} → {currentAnalysis.query.destination}
            </h2>
            <p className="text-xs text-slate-300">
              {recommended.title} ({recommended.corridorName}) • Departure{' '}
              {currentAnalysis.query.departureDate} at {currentAnalysis.query.departureTime}
            </p>
          </div>

          {/* Recommendation Key Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/10 px-4 py-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-300">Total Distance</p>
              <p className="text-lg font-bold tabular-nums mt-0.5">
                {recommended.distanceMiles.toLocaleString()} mi
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 px-4 py-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-300">Est. Travel Time</p>
              <p className="text-lg font-bold tabular-nums mt-0.5">
                {recommended.durationFormatted}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 px-4 py-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-300">Avg Weather Risk</p>
              <p className="text-lg font-bold text-[#5EEAD4] tabular-nums mt-0.5">
                {recommended.avgRiskScore} / 100
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 px-4 py-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-300 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 text-amber-300" /> Severe Miles
              </p>
              <p className="text-lg font-bold tabular-nums mt-0.5">{severeMilesTotal} mi</p>
            </div>
          </div>
        </div>

        {/* Action Strip */}
        <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-300">
            Currently inspecting <strong className="text-white">{selectedRoute.title}</strong> on map and checkpoint log.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/plan-route')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Modify Route
            </button>
            <button
              type="button"
              onClick={() => navigate('/route-comparison')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              Full Comparison
            </button>
            <button
              type="button"
              onClick={() => navigate('/weather-intelligence')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-[#102A43] hover:text-white transition-colors cursor-pointer"
            >
              <CloudRainWind className="h-3.5 w-3.5" />
              Weather Forecast
            </button>
          </div>
        </div>
      </section>

      {/* B. Three Route Comparison Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {currentAnalysis.routes.map((route) => (
          <RouteCard
            key={route.id}
            route={route}
            isSelected={route.id === selectedRouteId}
            onSelect={(id) => {
              sim.stopSimulation()
              driving.stopDriving()
              setSelectedRouteId(id)
              setFocusedCheckpoint(null)
            }}
            onStartDriving={handleStartDriving}
          />
        ))}
      </section>

      {/* C. Interactive Route Map */}
      <section ref={mapSectionRef}>
        <RouteMap
          analysis={currentAnalysis}
          selectedRouteId={selectedRouteId}
          onSelectRoute={(id) => {
            setSelectedRouteId(id)
            setFocusedCheckpoint(null)
          }}
          focusedCheckpoint={focusedCheckpoint}
          sim={sim}
          driving={driving}
        />
      </section>

      {/* D. Weather Checkpoint Table */}
      <section>
        <CheckpointTable
          checkpoints={selectedRoute.checkpoints}
          routeTitle={selectedRoute.title}
          selectedCheckpointId={focusedCheckpoint?.id}
          onSelectCheckpoint={(cp) => setFocusedCheckpoint(cp)}
        />
      </section>
    </motion.div>
  )
}
