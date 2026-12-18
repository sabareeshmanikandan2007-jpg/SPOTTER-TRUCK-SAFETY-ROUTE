import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Compass, Layers, Truck } from 'lucide-react'
import RouteComparisonPanel from '../components/routing/RouteComparison'
import DriverNavigationView from '../components/routing/DriverNavigationView'
import { useSpotter } from '../hooks/useSpotter'
import { useRouteAnalysis } from '../hooks/useRouteAnalysis'

export default function RouteComparison() {
  const navigate = useNavigate()
  const {
    currentAnalysis,
    selectedRouteId,
    setSelectedRouteId,
    tripHistory,
    loadTripAsAnalysis,
    commitAnalysis,
    showToast,
  } = useSpotter()

  const [viewMode, setViewMode] = useState('combined') // 'combined' | 'driver-nav'
  const { analyzeRoutes } = useRouteAnalysis()

  const handleCorridorSwitch = async (e) => {
    const trip = tripHistory.find((t) => t.id === e.target.value)
    if (trip) {
      await loadTripAsAnalysis(trip)
    }
  }

  const handleOpenDriverNav = (routeId) => {
    if (routeId) setSelectedRouteId(routeId)
    setViewMode('driver-nav')
  }

  const handleReanalyzeInNav = async ({
    origin,
    originCoords,
    destination,
    departureDate,
    departureTime,
    loadWeight,
    samplingInterval,
  }) => {
    try {
      const updated = await analyzeRoutes({
        origin,
        ...(originCoords ? { originCoords } : {}),
        destination,
        departureDate: departureDate || currentAnalysis.query.departureDate,
        departureTime: departureTime || currentAnalysis.query.departureTime,
        loadWeight: loadWeight || currentAnalysis.query.loadWeight,
        samplingInterval: samplingInterval || currentAnalysis.query.samplingInterval,
      })
      commitAnalysis(updated)
      showToast(`Updated corridor: ${updated.query.origin} → ${updated.query.destination}`)
    } catch (err) {
      showToast(err?.message || 'Unable to update route corridor.')
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      {/* Unified Header Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#102A43]">
            Route Comparison & Weather Intelligence
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Select any route to inspect its live weather corridor map, or click the Safest Route for Truck Driver Navigation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Corridor Switcher */}
          <select
            onChange={handleCorridorSwitch}
            defaultValue=""
            aria-label="Switch corridor"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#102A43] outline-none focus:border-[#14B8A6] cursor-pointer"
          >
            <option value="" disabled>
              Switch recent corridor...
            </option>
            {tripHistory.slice(0, 8).map((t) => (
              <option key={t.id} value={t.id}>
                {t.origin} → {t.destination} ({t.date})
              </option>
            ))}
          </select>

          {/* View Mode Toggle */}
          <div className="inline-flex rounded-xl bg-slate-200/70 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('combined')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${viewMode === 'combined'
                ? 'bg-[#102A43] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#102A43]'
                }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Comparison & Weather
            </button>
            <button
              type="button"
              onClick={() => setViewMode('driver-nav')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${viewMode === 'driver-nav'
                ? 'bg-[#1D4ED8] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#102A43]'
                }`}
            >
              <Truck className="h-3.5 w-3.5" />
              Driver Navigation View
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/plan-route')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#102A43] hover:bg-[#163A5F] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-[#14B8A6]" />
            Plan New Route
          </button>
        </div>
      </div>

      {viewMode === 'driver-nav' ? (
        <DriverNavigationView
          key={currentAnalysis.analysisId}
          analysis={currentAnalysis}
          selectedRouteId={selectedRouteId}
          onSelectRoute={setSelectedRouteId}
          onBackToComparison={() => setViewMode('combined')}
          onReanalyzeCorridor={handleReanalyzeInNav}
          onNotify={showToast}
        />
      ) : (
        <RouteComparisonPanel
          analysis={currentAnalysis}
          selectedRouteId={selectedRouteId}
          onSelectRoute={setSelectedRouteId}
          onOpenDriverNav={handleOpenDriverNav}
        />
      )}
    </motion.div>
  )
}
