import { useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CloudLightning, Scale, ShieldCheck, Waypoints } from 'lucide-react'
import RouteForm from '../components/routing/RouteForm'
import { RouteAnalysisSkeleton } from '../components/common/LoadingSkeleton'
import { useRouteAnalysis } from '../hooks/useRouteAnalysis'
import { useSpotter } from '../hooks/useSpotter'

export default function PlanRoute() {
  const navigate = useNavigate()
  const location = useLocation()
  const { settings, commitAnalysis, currentAnalysis } = useSpotter()
  const { analyzeRoutes, isAnalyzing, error } = useRouteAnalysis()

  const initialValues = {
    origin: location.state?.presetOrigin || currentAnalysis.query.origin || 'Chicago, IL',
    destination: currentAnalysis.query.destination || 'Denver, CO',
    departureDate: currentAnalysis.query.departureDate || '2026-12-16',
    departureTime: currentAnalysis.query.departureTime || '08:30',
    loadWeight: settings.defaultWeight || 42000,
    samplingInterval: settings.defaultInterval || 25,
  }

  const handleAnalyze = async (formParams) => {
    const result = await analyzeRoutes(formParams)
    commitAnalysis(result)
    navigate('/route-results')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Page Intro */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#102A43]">Plan a Weather-Aware Route</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Evaluate Route A (Fastest), Route B (Safest), and Route C (Alternative) against real-time corridor hazards.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-xs font-semibold text-[#0D9488] self-start">
          <ShieldCheck className="h-4 w-4" />
          3-Corridor Safety Engine
        </span>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Main Form or Analysis Loading Skeleton */}
      {isAnalyzing ? (
        <RouteAnalysisSkeleton />
      ) : (
        <>
          <RouteForm
            initialValues={initialValues}
            onSubmit={handleAnalyze}
            isLoading={isAnalyzing}
          />

          {/* Engineering Context Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-[#102A43]/8 text-[#102A43] flex items-center justify-center shrink-0">
                <Scale className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#102A43]">Load-Adjusted Physics</h3>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Light trailers (&lt;22,000 lb) receive elevated crosswind risk weighting; heavy freight (&gt;55,000 lb) adjusts wet/snow braking risk.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-[#14B8A6]/12 text-[#0D9488] flex items-center justify-center shrink-0">
                <Waypoints className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#102A43]">Interval Checkpoint Sampling</h3>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Choose 10, 25, or 50-mile weather sampling resolution based on corridor storm volatility and dispatch precision needs.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <CloudLightning className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#102A43]">Multi-Route Comparison</h3>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Every analysis benchmarks fastest ETA against weather-shielded detours and secondary freight bypasses.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </motion.div>
  )
}
