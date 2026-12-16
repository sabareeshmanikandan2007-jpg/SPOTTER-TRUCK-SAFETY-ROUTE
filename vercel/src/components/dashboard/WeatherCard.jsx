import { Wind, CloudRain, Snowflake, Thermometer } from 'lucide-react'
import RiskBadge from '../common/RiskBadge'

const WEATHER_ICON_MAP = {
  wind: { icon: Wind, color: 'text-sky-600 bg-sky-50' },
  rain: { icon: CloudRain, color: 'text-blue-600 bg-blue-50' },
  snow: { icon: Snowflake, color: 'text-indigo-600 bg-indigo-50' },
  temp: { icon: Thermometer, color: 'text-teal-600 bg-teal-50' },
}

export default function WeatherCard({ metric }) {
  const cfg = WEATHER_ICON_MAP[metric.id] || WEATHER_ICON_MAP.wind
  const Icon = cfg.icon

  return (
    <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all">
      <div className="flex items-center justify-between gap-2">
        <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${cfg.color}`}>
          <Icon className="h-4 w-4" />
        </div>
        <RiskBadge level={metric.riskLevel} />
      </div>

      <div className="mt-3">
        <p className="text-xs font-medium text-slate-500">{metric.label}</p>
        <p className="text-xl font-bold text-[#102A43] mt-0.5 tabular-nums">{metric.value}</p>
        <p className="text-[11px] text-slate-400 mt-1">{metric.sublabel}</p>
      </div>
    </div>
  )
}
