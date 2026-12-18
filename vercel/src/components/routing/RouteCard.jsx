import { CheckCircle2, Clock, MapPin, Navigation, ShieldCheck } from 'lucide-react'
import RiskBadge from '../common/RiskBadge'

export default function RouteCard({ route, isSelected, onSelect, onStartDriving }) {
  const total = route.distanceMiles || 1
  const lowPct = (route.lowMiles / total) * 100
  const modPct = (route.moderateMiles / total) * 100
  const highPct = (route.highMiles / total) * 100
  const sevPct = ((route.severeMiles + (route.noTravelMiles || 0)) / total) * 100

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(route.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(route.id)
        }
      }}
      className={`rounded-2xl bg-white p-5 transition-all cursor-pointer flex flex-col justify-between ${isSelected
        ? 'border-2 border-[#14B8A6] ring-4 ring-[#14B8A6]/10 shadow-md'
        : route.recommended
          ? 'border border-[#14B8A6]/50 shadow-sm hover:shadow-md'
          : 'border border-slate-200/90 shadow-xs hover:border-slate-300 hover:shadow-sm'
        }`}
    >
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full shrink-0"
                style={{ backgroundColor: route.color }}
              />
              <h3 className="text-sm font-bold text-[#102A43]">{route.title}</h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 pl-5">{route.corridorName}</p>
          </div>

          {route.recommended ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#14B8A6]/15 text-[#0D9488] border border-[#14B8A6]/30 text-[11px] font-bold shrink-0">
              <ShieldCheck className="h-3.5 w-3.5" />
              Recommended
            </span>
          ) : (
            <RiskBadge level={route.riskLevel} />
          )}
        </div>

        {/* Distance & Duration */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Navigation className="h-3 w-3" /> Total Distance
            </p>
            <p className="text-base font-bold text-[#102A43] mt-0.5 tabular-nums">
              {route.distanceMiles.toLocaleString()} mi
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Est. Travel Time
            </p>
            <p className="text-base font-bold text-[#102A43] mt-0.5 tabular-nums">
              {route.durationFormatted}
            </p>
          </div>
        </div>

        {/* Risk Exposure Progress Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="font-semibold text-slate-600">Weather Risk Exposure</span>
            <span className="font-bold text-[#102A43] tabular-nums">
              Avg Score: {route.avgRiskScore} / 100
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
            {lowPct > 0 && (
              <div style={{ width: `${lowPct}%` }} className="bg-emerald-500 h-full" />
            )}
            {modPct > 0 && (
              <div style={{ width: `${modPct}%` }} className="bg-amber-400 h-full" />
            )}
            {highPct > 0 && (
              <div style={{ width: `${highPct}%` }} className="bg-orange-500 h-full" />
            )}
            {sevPct > 0 && (
              <div style={{ width: `${sevPct}%` }} className="bg-red-600 h-full" />
            )}
          </div>
        </div>

        {/* Miles Breakdown */}
        <div className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Low-risk miles
            </span>
            <span className="font-semibold text-[#172B4D] tabular-nums">{route.lowMiles} mi</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> Moderate miles
            </span>
            <span className="font-semibold text-[#172B4D] tabular-nums">
              {route.moderateMiles} mi
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-500" /> High-risk miles
            </span>
            <span className="font-semibold text-[#172B4D] tabular-nums">{route.highMiles} mi</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-red-600" /> Severe miles
            </span>
            <span className="font-semibold text-red-700 tabular-nums">
              {route.severeMiles + (route.noTravelMiles || 0)} mi
            </span>
          </div>
        </div>
      </div>

      {/* Footer Status & Start Driving Action */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {route.checkpointCount} pts
          </span>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
              isSelected ? 'text-[#0D9488]' : 'text-slate-400'
            }`}
          >
            {isSelected ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-[#14B8A6]" /> Active
              </>
            ) : (
              'Click to view'
            )}
          </span>
        </div>

        {onStartDriving && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onStartDriving(route.id)
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-3.5 py-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <Navigation className="h-3 w-3" />
            Start Driving
          </button>
        )}
      </div>
    </div>
  )
}
