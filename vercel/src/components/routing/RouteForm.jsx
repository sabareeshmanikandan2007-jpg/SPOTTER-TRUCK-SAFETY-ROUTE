import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  Calendar,
  Clock,
  Compass,
  Flag,
  Loader2,
  LocateFixed,
  MapPin,
  Radar,
  Scale,
  Sparkles,
} from 'lucide-react'
import { FREIGHT_LOCATIONS, findLocationByName } from '../../data/mockLocations'
import { getLoadWeightProfile } from '../../utils/riskUtils'
import { isWithinCityRadius, requestBrowserLocation } from '../../utils/geolocation'

const PRESET_CORRIDORS = [
  { label: 'Coimbatore → Bengaluru', origin: 'Coimbatore, TN', destination: 'Bengaluru, KA', weight: 42000 },
  { label: 'Chicago → Denver', origin: 'Chicago, IL', destination: 'Denver, CO', weight: 42000 },
  { label: 'Seattle → Salt Lake City', origin: 'Seattle, WA', destination: 'Salt Lake City, UT', weight: 36500 },
  { label: 'Dallas → Atlanta', origin: 'Dallas, TX', destination: 'Atlanta, GA', weight: 48000 },
]

function LocationAutocomplete({
  id,
  label,
  value,
  onChange,
  placeholder,
  icon: Icon,
  iconColor,
  error,
  rightAction,
  helperNote,
}) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef(null)

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const filtered = FREIGHT_LOCATIONS.filter((loc) => {
    const q = value.trim().toLowerCase()
    if (!q) return true
    const aliases = (loc.aliases || []).join(' ').toLowerCase()
    return (
      loc.name.toLowerCase().includes(q) ||
      loc.hub.toLowerCase().includes(q) ||
      loc.highway.toLowerCase().includes(q) ||
      aliases.includes(q)
    )
  }).slice(0, 6)

  return (
    <div className="relative" ref={wrapperRef}>
      <label htmlFor={id} className="block text-xs font-semibold text-[#102A43] mb-1.5">
        {label}
      </label>
      <div
        className={`flex items-center gap-2.5 rounded-xl border bg-white px-3.5 py-2.5 transition-all ${
          error
            ? 'border-red-400 ring-2 ring-red-100'
            : 'border-slate-200 focus-within:border-[#14B8A6] focus-within:ring-2 focus-within:ring-[#14B8A6]/15'
        }`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
        <input
          id={id}
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value)
            setOpen(true)
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full text-sm font-medium text-[#172B4D] placeholder:text-slate-400 bg-transparent outline-none"
        />
        {rightAction}
      </div>
      {error ? (
        <p className="mt-1 text-[11px] font-medium text-red-600">{error}</p>
      ) : helperNote ? (
        <p className="mt-1 text-[11px] font-medium text-[#0D9488]">{helperNote}</p>
      ) : null}

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-40 max-h-60 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="px-3.5 py-2.5 text-xs text-slate-500">
              Custom location &ldquo;{value}&rdquo; will be geocoded along nearest highway hub.
            </div>
          ) : (
            filtered.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => {
                  onChange(loc.name)
                  setOpen(false)
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#102A43] truncate">{loc.name}</p>
                  <p className="text-[11px] text-slate-400 truncate">{loc.hub}</p>
                </div>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                  {loc.highway}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export default function RouteForm({ initialValues, onSubmit, isLoading }) {
  const [origin, setOrigin] = useState(initialValues?.origin || 'Chicago, IL')
  const [originCoords, setOriginCoords] = useState(null)
  const [locatingGps, setLocatingGps] = useState(false)
  const [gpsStatusNote, setGpsStatusNote] = useState('')
  const [destination, setDestination] = useState(initialValues?.destination || 'Denver, CO')
  const [departureDate, setDepartureDate] = useState(
    initialValues?.departureDate || '2026-12-18'
  )
  const [departureTime, setDepartureTime] = useState(initialValues?.departureTime || '08:30')
  const [loadWeight, setLoadWeight] = useState(String(initialValues?.loadWeight || 42000))
  const [samplingInterval, setSamplingInterval] = useState(
    Number(initialValues?.samplingInterval) || 25
  )
  const [errors, setErrors] = useState({})

  const weightProfile = getLoadWeightProfile(loadWeight)

  const handleSwap = () => {
    setOrigin(destination)
    setDestination(origin)
    setOriginCoords(null)
    setGpsStatusNote('')
    setErrors((prev) => ({ ...prev, origin: undefined, destination: undefined }))
  }

  const applyPreset = (preset) => {
    setOrigin(preset.origin)
    setDestination(preset.destination)
    setLoadWeight(String(preset.weight))
    setOriginCoords(null)
    setGpsStatusNote('')
    setErrors({})
  }

  const handleUseCurrentGps = async () => {
    setLocatingGps(true)
    setErrors((p) => ({ ...p, origin: undefined }))
    try {
      const gps = await requestBrowserLocation()
      setOrigin(gps.label)
      setOriginCoords(gps.coords)
      setGpsStatusNote(`Live GPS locked (${gps.coords[0]}, ${gps.coords[1]})`)
    } catch {
      setGpsStatusNote('Location access denied or unavailable — using typed city.')
    } finally {
      setLocatingGps(false)
    }
  }

  const validate = () => {
    const nextErrors = {}
    if (!origin.trim()) nextErrors.origin = 'Please enter a starting freight origin.'
    if (!destination.trim()) nextErrors.destination = 'Please enter a destination.'
    if (
      origin.trim() &&
      destination.trim() &&
      origin.trim().toLowerCase() === destination.trim().toLowerCase()
    ) {
      nextErrors.destination = 'Destination must be different from origin.'
    }
    if (!departureDate) nextErrors.departureDate = 'Select a departure date.'
    if (!departureTime) nextErrors.departureTime = 'Select a departure time.'

    const weightNum = Number(loadWeight)
    if (!loadWeight || Number.isNaN(weightNum) || weightNum < 1000 || weightNum > 120000) {
      nextErrors.loadWeight = 'Enter a valid truck load weight between 1,000 and 120,000 lb.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    let finalOrigin = origin.trim()
    let finalOriginCoords = originCoords

    // Ask browser location permission if not yet pinned by GPS; if user is inside the selected city, start from exact GPS coords
    if (!finalOriginCoords && typeof navigator !== 'undefined' && navigator.geolocation) {
      setLocatingGps(true)
      try {
        const gps = await requestBrowserLocation()
        const matchedCity = findLocationByName(finalOrigin)
        const cityMatchesText =
          gps.city &&
          finalOrigin.toLowerCase().includes(gps.city.toLowerCase().split(' ')[0])

        if (
          (matchedCity && isWithinCityRadius(gps.coords, [matchedCity.lat, matchedCity.lng], 65)) ||
          cityMatchesText
        ) {
          finalOrigin = gps.label
          finalOriginCoords = gps.coords
          setOrigin(gps.label)
          setOriginCoords(gps.coords)
          setGpsStatusNote(`Started from your exact GPS (${gps.coords[0]}, ${gps.coords[1]})`)
        }
      } catch {
        // Proceed smoothly with typed city center if location permission is denied
      } finally {
        setLocatingGps(false)
      }
    }

    onSubmit({
      origin: finalOrigin,
      ...(finalOriginCoords ? { originCoords: finalOriginCoords } : {}),
      destination: destination.trim(),
      departureDate,
      departureTime,
      loadWeight: Number(loadWeight),
      samplingInterval,
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white border border-slate-200/90 shadow-sm p-5 sm:p-7 space-y-6"
    >
      {/* Quick Presets Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-[#102A43]">Corridor Parameters</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Enter route details to compute fastest, safest, and alternative weather corridors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400 mr-1 inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-[#14B8A6]" /> Presets:
          </span>
          {PRESET_CORRIDORS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#14B8A6]/12 text-[11px] font-medium text-[#102A43] hover:text-[#0D9488] transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Origin + Swap + Destination */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-3 items-start">
        <LocationAutocomplete
          id="route-origin"
          label="Origin Location"
          value={origin}
          onChange={(val) => {
            setOrigin(val)
            setOriginCoords(null)
            setGpsStatusNote('')
            setErrors((p) => ({ ...p, origin: undefined }))
          }}
          placeholder="Search city or freight terminal..."
          icon={MapPin}
          iconColor="text-emerald-600"
          error={errors.origin}
          helperNote={gpsStatusNote}
          rightAction={
            <button
              type="button"
              onClick={handleUseCurrentGps}
              disabled={locatingGps}
              title="Use my current GPS location"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-[#14B8A6]/15 px-2.5 py-1 text-[11px] font-semibold text-[#102A43] hover:text-[#0D9488] shrink-0 cursor-pointer"
            >
              {locatingGps ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#14B8A6]" />
              ) : (
                <LocateFixed className="h-3.5 w-3.5 text-[#14B8A6]" />
              )}
              <span className="hidden sm:inline">My GPS</span>
            </button>
          }
        />

        <div className="flex justify-center lg:pt-6">
          <button
            type="button"
            onClick={handleSwap}
            title="Swap origin and destination"
            aria-label="Swap origin and destination"
            className="h-10 w-10 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#102A43] hover:text-white hover:border-[#102A43] text-[#102A43] flex items-center justify-center transition-all shadow-2xs cursor-pointer"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>

        <LocationAutocomplete
          id="route-destination"
          label="Destination Location"
          value={destination}
          onChange={(val) => {
            setDestination(val)
            setErrors((p) => ({ ...p, destination: undefined }))
          }}
          placeholder="Search destination city or terminal..."
          icon={Flag}
          iconColor="text-[#14B8A6]"
          error={errors.destination}
        />
      </div>

      {/* Date, Time, Load Weight */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label htmlFor="departure-date" className="block text-xs font-semibold text-[#102A43] mb-1.5">
            Departure Date
          </label>
          <div
            className={`flex items-center gap-2.5 rounded-xl border bg-white px-3.5 py-2.5 ${
              errors.departureDate
                ? 'border-red-400 ring-2 ring-red-100'
                : 'border-slate-200 focus-within:border-[#14B8A6] focus-within:ring-2 focus-within:ring-[#14B8A6]/15'
            }`}
          >
            <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              id="departure-date"
              type="date"
              value={departureDate}
              onChange={(e) => {
                setDepartureDate(e.target.value)
                setErrors((p) => ({ ...p, departureDate: undefined }))
              }}
              className="w-full text-sm font-medium text-[#172B4D] bg-transparent outline-none"
            />
          </div>
          {errors.departureDate && (
            <p className="mt-1 text-[11px] font-medium text-red-600">{errors.departureDate}</p>
          )}
        </div>

        <div>
          <label htmlFor="departure-time" className="block text-xs font-semibold text-[#102A43] mb-1.5">
            Departure Time
          </label>
          <div
            className={`flex items-center gap-2.5 rounded-xl border bg-white px-3.5 py-2.5 ${
              errors.departureTime
                ? 'border-red-400 ring-2 ring-red-100'
                : 'border-slate-200 focus-within:border-[#14B8A6] focus-within:ring-2 focus-within:ring-[#14B8A6]/15'
            }`}
          >
            <Clock className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              id="departure-time"
              type="time"
              value={departureTime}
              onChange={(e) => {
                setDepartureTime(e.target.value)
                setErrors((p) => ({ ...p, departureTime: undefined }))
              }}
              className="w-full text-sm font-medium text-[#172B4D] bg-transparent outline-none"
            />
          </div>
          {errors.departureTime && (
            <p className="mt-1 text-[11px] font-medium text-red-600">{errors.departureTime}</p>
          )}
        </div>

        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="load-weight" className="block text-xs font-semibold text-[#102A43] mb-1.5">
            Truck Load Weight
          </label>
          <div
            className={`flex items-center gap-2.5 rounded-xl border bg-white px-3.5 py-2.5 ${
              errors.loadWeight
                ? 'border-red-400 ring-2 ring-red-100'
                : 'border-slate-200 focus-within:border-[#14B8A6] focus-within:ring-2 focus-within:ring-[#14B8A6]/15'
            }`}
          >
            <Scale className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              id="load-weight"
              type="number"
              min="1000"
              max="120000"
              step="500"
              value={loadWeight}
              onChange={(e) => {
                setLoadWeight(e.target.value)
                setErrors((p) => ({ ...p, loadWeight: undefined }))
              }}
              className="w-full text-sm font-medium text-[#172B4D] bg-transparent outline-none tabular-nums"
            />
            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
              lb
            </span>
          </div>
          {errors.loadWeight ? (
            <p className="mt-1 text-[11px] font-medium text-red-600">{errors.loadWeight}</p>
          ) : (
            <p className="mt-1 text-[11px] text-slate-500">{weightProfile.label}</p>
          )}
        </div>
      </div>

      {/* Weather Sampling Interval + Submit */}
      <div className="pt-2 flex flex-col md:flex-row md:items-end justify-between gap-5 border-t border-slate-100">
        <div>
          <label className="block text-xs font-semibold text-[#102A43] mb-2">
            Weather Sampling Interval
          </label>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/80">
            {[10, 25, 50].map((miles) => {
              const active = samplingInterval === miles
              return (
                <button
                  key={miles}
                  type="button"
                  onClick={() => setSamplingInterval(miles)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#102A43] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#102A43]'
                  }`}
                >
                  {miles} miles
                </button>
              )
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400 flex items-center gap-1">
            <Radar className="h-3 w-3 text-[#14B8A6]" />
            Samples wind gusts, precipitation & surface risk every {samplingInterval} miles
          </p>
        </div>

        <button
          type="submit"
          disabled={isLoading || locatingGps}
          className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#102A43] hover:bg-[#163A5F] disabled:opacity-70 text-white font-semibold text-sm px-7 py-3.5 shadow-sm hover:shadow-md transition-all cursor-pointer"
        >
          {isLoading || locatingGps ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#14B8A6]" />
              {locatingGps ? 'Checking Location Access...' : 'Analyzing Weather Corridors...'}
            </>
          ) : (
            <>
              <Compass className="h-4 w-4 text-[#14B8A6]" />
              Analyze Routes
            </>
          )}
        </button>
      </div>
    </form>
  )
}
