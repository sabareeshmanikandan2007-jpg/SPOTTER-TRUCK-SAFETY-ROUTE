import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Database, Save, Shield, Sliders, User } from 'lucide-react'
import { useSpotter } from '../hooks/useSpotter'

export default function Settings() {
  const { settings, updateSettings, apiStatus } = useSpotter()
  const [formState, setFormState] = useState(settings)

  const handleSubmit = (e) => {
    e.preventDefault()
    updateSettings(formState)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 max-w-5xl"
    >
      <div>
        <h2 className="text-xl font-bold text-[#102A43]">Platform & Fleet Settings</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Configure default truck parameters, hazard alert thresholds, and future Django REST API connectivity.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Dispatch Defaults */}
        <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Sliders className="h-4 w-4 text-[#14B8A6]" />
            <h3 className="text-sm font-bold text-[#102A43]">Default Route Planning Parameters</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                Default Truck Load Weight (lb)
              </label>
              <input
                type="number"
                min="1000"
                max="120000"
                step="500"
                value={formState.defaultWeight}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, defaultWeight: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-[#172B4D] outline-none focus:border-[#14B8A6]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                Default Weather Sampling Interval
              </label>
              <select
                value={formState.defaultInterval}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, defaultInterval: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-[#172B4D] outline-none focus:border-[#14B8A6] bg-white"
              >
                <option value={10}>10 miles (High Precision)</option>
                <option value={25}>25 miles (Standard)</option>
                <option value={50}>50 miles (Long-Haul Overview)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                Wind Gust Alert Threshold (mph)
              </label>
              <input
                type="number"
                min="20"
                max="80"
                value={formState.windAlertThreshold}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, windAlertThreshold: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-[#172B4D] outline-none focus:border-[#14B8A6]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                Snowfall Advisory Threshold (in/hr)
              </label>
              <input
                type="number"
                min="0.5"
                max="6"
                step="0.5"
                value={formState.snowAlertThreshold}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, snowAlertThreshold: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-[#172B4D] outline-none focus:border-[#14B8A6]"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 pt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formState.autoRerouteSevere}
              onChange={(e) =>
                setFormState((p) => ({ ...p, autoRerouteSevere: e.target.checked }))
              }
              className="h-4 w-4 rounded accent-[#14B8A6]"
            />
            <span className="text-xs font-medium text-[#172B4D]">
              Automatically highlight Safest Route (Route B) when severe weather miles exceed 15 mi
            </span>
          </label>
        </div>

        {/* Account & Backend API Readiness */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <User className="h-4 w-4 text-[#14B8A6]" />
              <h3 className="text-sm font-bold text-[#102A43]">Dispatcher Profile</h3>
            </div>
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-full bg-[#102A43] text-white font-bold flex items-center justify-center">
                MV
              </div>
              <div>
                <p className="text-sm font-bold text-[#102A43]">Marcus Vance</p>
                <p className="text-xs text-slate-500">m.vance@spotterfreight.io • Senior Dispatcher</p>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0D9488]">
                  <Shield className="h-3 w-3" /> Spotter Enterprise Fleet License
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <Database className="h-4 w-4 text-[#14B8A6]" />
                <h3 className="text-sm font-bold text-[#102A43]">Django REST API Target</h3>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
                  apiStatus === 'connected'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {apiStatus === 'connected' ? 'Django REST API Live' : 'Offline Fallback'}
              </span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                API Endpoint Base URL
              </label>
              <input
                type="text"
                value={formState.apiBaseUrl}
                onChange={(e) => setFormState((p) => ({ ...p, apiBaseUrl: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-mono text-[#172B4D] outline-none focus:border-[#14B8A6]"
              />
              <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1">
                <Check className="h-3 w-3 text-[#14B8A6]" /> Connected to OSRM Routing + Open-Meteo Forecast via Django REST.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#102A43] hover:bg-[#163A5F] text-white text-sm font-semibold px-6 py-3 shadow-sm cursor-pointer"
          >
            <Save className="h-4 w-4 text-[#14B8A6]" />
            Save Settings
          </button>
        </div>
      </form>
    </motion.div>
  )
}
