import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import { Marker, useMap } from 'react-leaflet'
import {
  Crosshair,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'

const BANNER_TONES = {
  Low: 'bg-[#166534] border-emerald-400/30',
  Moderate: 'bg-[#92400E] border-amber-400/30',
  High: 'bg-[#C2410C] border-orange-400/30',
  Severe: 'bg-[#B91C1C] border-red-400/30',
  'No Travel': 'bg-[#7F1D1D] border-rose-400/40',
}

function createTruckNavIcon(bearingDeg) {
  return L.divIcon({
    className: 'spotter-truck-nav-marker',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#FFFFFF;border:3px solid #1D4ED8;box-shadow:0 4px 14px rgba(15,23,42,0.38);">
      <svg viewBox="0 0 24 24" width="18" height="18" style="transform:rotate(${Math.round(
        bearingDeg
      )}deg);transition:transform 0.15s linear;" fill="#1D4ED8">
        <path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/>
      </svg>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  })
}

export function SimulationMapLayer({ sim }) {
  const map = useMap()
  const icon = useMemo(
    () => createTruckNavIcon(sim.bearingDeg),
    [sim.bearingDeg]
  )

  useEffect(() => {
    if (!sim.isActive || !sim.following || !sim.currentPosition) return
    map.panTo(sim.currentPosition, { animate: true, duration: 0.25 })
  }, [map, sim.isActive, sim.following, sim.currentPosition])

  if (!sim.isActive || !sim.currentPosition) return null

  return <Marker position={sim.currentPosition} icon={icon} zIndexOffset={1000} />
}

export function SimulationHudOverlays({ sim, activeRoute }) {
  if (!sim.isActive || !activeRoute) return null

  const arrived = sim.progress >= 1
  const cp = sim.nextCheckpoint
  const riskLevel = arrived ? activeRoute.riskLevel : cp?.riskLevel || activeRoute.riskLevel || 'Low'
  const bannerClass = BANNER_TONES[riskLevel] || BANNER_TONES.Low

  return (
    <>
      {/* TOP FLOATING NAVIGATION BANNER (Image 3 style) */}
      <div className="absolute top-3 left-3 right-3 z-[450] flex justify-center pointer-events-none">
        <div
          className={`pointer-events-auto max-w-2xl w-full rounded-2xl border text-white shadow-xl px-4 py-3 flex items-center justify-between gap-3 transition-colors ${bannerClass}`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
              <Navigation className="h-4 w-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold truncate">
                Drive via {activeRoute.code} — {activeRoute.corridorName}
              </p>
              <p className="text-[11px] text-white/90 truncate mt-0.5">
                {arrived
                  ? `Arrived at destination • Completed ${activeRoute.distanceMiles.toLocaleString()} miles`
                  : cp
                  ? `Next checkpoint: ${cp.shortName} in ${sim.distanceToNextCp} mi • Wind ${cp.windSpeed} mph • Rain ${cp.rainfall} in/h`
                  : `En route • ${sim.remainingMiles} mi remaining`}
              </p>
              <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-black/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                {arrived ? 'Destination Reached' : `${riskLevel} Risk`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={sim.toggleVoice}
            title={sim.voiceEnabled ? 'Mute voice alerts' : 'Enable voice alerts'}
            className="h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            {sim.voiceEnabled ? (
              <Volume2 className="h-4 w-4 text-white" />
            ) : (
              <VolumeX className="h-4 w-4 text-white/80" />
            )}
          </button>
        </div>
      </div>

      {/* BOTTOM FLOATING HUD TELEMETRY PILL (Image 3 style) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[450] w-[calc(100%-2rem)] max-w-xl pointer-events-none flex justify-center">
        <div className="pointer-events-auto rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-sm font-extrabold text-emerald-700 leading-tight tabular-nums">
                {sim.remainingFormatted}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {sim.remainingMiles.toLocaleString()} mi left • {Math.round(sim.progress * 100)}%
              </p>
            </div>

            <div className="h-7 w-px bg-slate-200" />

            <div className="text-center px-1">
              <p className="text-sm font-extrabold text-[#102A43] leading-tight tabular-nums">
                {sim.currentSpeedMph}
              </p>
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                MPH
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={sim.togglePlay}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-[#102A43] cursor-pointer"
            >
              {sim.isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#1D4ED8]" /> Pause
                </>
              ) : arrived ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5 text-emerald-600" /> Replay
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-600" /> Simulate
                </>
              )}
            </button>

            <button
              type="button"
              onClick={sim.cycleSpeed}
              title="Simulation speed"
              className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-[#102A43] tabular-nums cursor-pointer"
            >
              {sim.speedMultiplier}x
            </button>

            <button
              type="button"
              onClick={sim.toggleFollow}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                sim.following
                  ? 'border-blue-300 bg-blue-50 text-[#1D4ED8]'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              {sim.following ? 'Following' : 'Free'}
            </button>

            <button
              type="button"
              onClick={sim.stopSimulation}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
