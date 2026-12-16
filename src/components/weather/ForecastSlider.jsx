import { Clock, Minus, Plus } from 'lucide-react'
import { addHoursToDateTime } from '../../utils/riskUtils'

const QUICK_HOURS = [0, 6, 12, 18, 24, 36, 48]

export default function ForecastSlider({
  forecastHour,
  onChangeHour,
  departureDate,
  departureTime,
}) {
  const formattedTargetTime = addHoursToDateTime(departureDate, departureTime, forecastHour)

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-[#102A43] text-[#14B8A6] flex items-center justify-center">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#102A43]">
              48-Hour Dynamic Forecast Timeline
            </h3>
            <p className="text-xs text-slate-500">
              Slide to inspect shifting storm cells and wind corridors along the route
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-lg bg-[#102A43] text-white text-xs font-bold tabular-nums">
            +{forecastHour}h Forecast
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-[#0D9488] text-xs font-semibold">
            {formattedTargetTime}
          </span>
        </div>
      </div>

      {/* Slider Row */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChangeHour(Math.max(0, forecastHour - 3))}
          disabled={forecastHour <= 0}
          aria-label="Step back 3 hours"
          className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <div className="flex-1">
          <input
            type="range"
            min={0}
            max={48}
            step={1}
            value={forecastHour}
            onChange={(e) => onChangeHour(Number(e.target.value))}
            aria-label="Forecast hour offset"
            style={{
              background: `linear-gradient(to right, #14B8A6 ${(forecastHour / 48) * 100}%, #E2E8F0 ${
                (forecastHour / 48) * 100
              }%)`,
            }}
            className="w-full spotter-slider rounded-full h-2"
          />
          <div className="flex justify-between text-[10px] font-medium text-slate-400 mt-1.5 px-0.5 tabular-nums">
            <span>0h (Departure)</span>
            <span>12h</span>
            <span>24h</span>
            <span>36h</span>
            <span>48h</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onChangeHour(Math.min(48, forecastHour + 3))}
          disabled={forecastHour >= 48}
          aria-label="Step forward 3 hours"
          className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Quick Presets */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-400 mr-1">Jump to:</span>
        {QUICK_HOURS.map((hr) => (
          <button
            key={hr}
            type="button"
            onClick={() => onChangeHour(hr)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
              forecastHour === hr
                ? 'bg-[#14B8A6] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            +{hr}h
          </button>
        ))}
      </div>
    </div>
  )
}
