import {
  Route,
  ShieldCheck,
  AlertTriangle,
  Gauge,
  TrendingUp,
  TrendingDown,
} from 'lucide-react'

const ICON_MAP = {
  'routes-analyzed': Route,
  'safe-routes': ShieldCheck,
  'weather-alerts': AlertTriangle,
  'avg-travel-risk': Gauge,
}

const TONE_MAP = {
  navy: {
    iconBg: 'bg-[#102A43]/8 text-[#102A43]',
    bar: 'bg-[#102A43]',
    badge: 'bg-slate-100 text-[#102A43]',
  },
  teal: {
    iconBg: 'bg-[#14B8A6]/12 text-[#0D9488]',
    bar: 'bg-[#14B8A6]',
    badge: 'bg-emerald-50 text-emerald-700',
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-600',
    bar: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700',
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-600',
    bar: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700',
  },
}

export default function StatCard({ stat }) {
  const Icon = ICON_MAP[stat.id] || Route
  const tone = TONE_MAP[stat.tone] || TONE_MAP.navy
  const maxSpark = Math.max(...stat.sparkline, 1)

  return (
    <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs hover:shadow-md hover:border-slate-300 transition-all">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {stat.label}
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-bold text-[#102A43] tracking-tight tabular-nums">
              {stat.value}
            </span>
            {stat.unit && (
              <span className="text-xs font-semibold text-slate-400">{stat.unit}</span>
            )}
          </div>
        </div>

        <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${tone.iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {/* Comparison indicator + mini visual bar chart */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-between gap-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${tone.badge}`}
          >
            {stat.trend === 'up' ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {stat.change}
          </span>
          <span className="text-[11px] text-slate-400 truncate">{stat.changeLabel}</span>
        </div>

        {/* Subtle sparkline bars */}
        <div className="flex items-end gap-1 h-6 shrink-0" aria-hidden="true">
          {stat.sparkline.map((val, idx) => (
            <span
              key={idx}
              style={{ height: `${Math.max(20, Math.round((val / maxSpark) * 100))}%` }}
              className={`w-1.5 rounded-xs ${
                idx === stat.sparkline.length - 1 ? tone.bar : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
