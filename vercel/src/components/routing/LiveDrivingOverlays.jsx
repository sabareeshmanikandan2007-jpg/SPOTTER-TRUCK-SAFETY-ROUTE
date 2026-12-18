import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import { Circle, Marker, Popup, useMap } from 'react-leaflet'
import {
  AlertTriangle,
  ArrowUp,
  Compass,
  CornerUpRight,
  Crosshair,
  GitFork,
  Leaf,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'

function createLiveGpsDotIcon() {
  return L.divIcon({
    className: 'spotter-live-gps-dot',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:9999px;background:#2563EB;border:3.5px solid #FFFFFF;box-shadow:0 3px 10px rgba(37,99,235,0.5);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  })
}

function createReportedHazardIcon() {
  return L.divIcon({
    className: 'spotter-reported-hazard',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:9999px;background:#D97706;color:#FFFFFF;border:2px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.3);font-weight:800;font-size:12px;">!</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  })
}

export function LiveDrivingMapLayer({ driving }) {
  const map = useMap()
  const gpsIcon = useMemo(() => createLiveGpsDotIcon(), [])
  const hazardIcon = useMemo(() => createReportedHazardIcon(), [])

  useEffect(() => {
    if (!driving.isDriving || !driving.liveCoords) return
    map.flyTo(driving.liveCoords, 13, { duration: 0.7 })
  }, [map, driving.isDriving, driving.recenterTick, driving.liveCoords])

  if (!driving.isDriving) return null

  return (
    <>
      <Circle
        center={driving.liveCoords}
        radius={450}
        pathOptions={{
          color: '#2563EB',
          weight: 1,
          fillColor: '#3B82F6',
          fillOpacity: 0.16,
        }}
      />
      <Marker position={driving.liveCoords} icon={gpsIcon} zIndexOffset={1100}>
        <Popup>
          <div className="p-2.5 text-xs">
            <p className="font-bold text-[#102A43]">Your Live Truck Location</p>
            <p className="text-[11px] text-slate-500">
              {driving.liveCoords[0]}, {driving.liveCoords[1]}
            </p>
          </div>
        </Popup>
      </Marker>

      {driving.reportedHazards.map((hz) => (
        <Marker key={hz.id} position={[hz.lat, hz.lng]} icon={hazardIcon}>
          <Popup>
            <div className="p-2.5 text-xs">
              <p className="font-bold text-amber-700">Driver Hazard Report</p>
              <p className="text-[11px] text-slate-500">Reported at {hz.reportedAt}</p>
            </div>
          </Popup>
        </Marker>
      ))}
    </>
  )
}

export function LiveDrivingHudOverlays({
  driving,
  activeRoute,
  onFitCorridor,
  onToggleRoutesOverview,
  onSwitchToSimulation,
}) {
  if (!driving.isDriving || !activeRoute) return null

  const cp = driving.nextCheckpoint

  return (
    <>
      {/* TOP-LEFT DARK TEAL TURN-BY-TURN BANNER (Image 2 style) */}
      <div className="absolute top-3 left-3 z-[450] max-w-[340px] sm:max-w-sm pointer-events-none">
        <div className="pointer-events-auto rounded-2xl bg-[#0F534F] text-white shadow-xl px-4 py-3.5 flex items-center gap-3 border border-teal-400/20">
          <div className="h-9 w-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <ArrowUp className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-extrabold tracking-tight leading-tight">
              {driving.directionText}
            </p>
            <p className="text-[11px] text-teal-100 truncate mt-0.5">
              {activeRoute.corridorName}
            </p>
          </div>
        </div>

        <div className="pointer-events-auto mt-1 inline-flex items-center gap-1.5 rounded-xl bg-[#0B3E3B] text-white px-3.5 py-2 text-xs font-semibold shadow-lg border border-teal-400/20">
          <span>Then</span>
          <CornerUpRight className="h-3.5 w-3.5 text-teal-300" />
          <span className="truncate max-w-[230px]">
            {cp ? `${cp.shortName} (${cp.riskLevel} Risk)` : activeRoute.code}
          </span>
        </div>
      </div>

      {/* RIGHT-SIDE FLOATING CIRCULAR ACTION BUTTONS (Image 2 style) */}
      <div className="absolute top-4 right-3 z-[450] flex flex-col gap-2.5">
        <button
          type="button"
          onClick={driving.recenter}
          title="North / Compass Re-center"
          className="h-10 w-10 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow-lg flex items-center justify-center text-red-600 cursor-pointer"
        >
          <Compass className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={driving.toggleVoice}
          title={driving.voiceEnabled ? 'Mute voice guidance' : 'Enable voice guidance'}
          className="h-10 w-10 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow-lg flex items-center justify-center text-[#102A43] cursor-pointer"
        >
          {driving.voiceEnabled ? (
            <Volume2 className="h-4 w-4 text-[#0D9488]" />
          ) : (
            <VolumeX className="h-4 w-4 text-slate-600" />
          )}
        </button>

        {onToggleRoutesOverview && (
          <button
            type="button"
            onClick={onToggleRoutesOverview}
            title="Show full route overview"
            className="h-10 w-10 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow-lg flex items-center justify-center text-[#102A43] cursor-pointer"
          >
            <GitFork className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* BOTTOM FLOATING RE-CENTER & REPORT PILLS + BOTTOM NAVIGATION BAR (Image 2 style) */}
      <div className="absolute bottom-3 left-3 right-3 z-[450] space-y-2.5 pointer-events-none">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={driving.recenter}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow-lg px-4 py-2 text-xs font-bold text-[#0F534F] cursor-pointer"
          >
            <Crosshair className="h-3.5 w-3.5" />
            Re-center
          </button>

          <button
            type="button"
            onClick={driving.reportHazard}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow-lg px-4 py-2 text-xs font-bold text-[#102A43] cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            Report
          </button>
        </div>

        {/* Bottom White Navigation Sheet */}
        <div className="pointer-events-auto rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-2xl px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              driving.stopDriving()
              onFitCorridor?.()
            }}
            title="Exit Live Driving"
            className="h-10 w-10 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-[#102A43] shrink-0 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="text-center min-w-0">
            <div className="flex items-center justify-center gap-1.5">
              <span className="text-lg sm:text-xl font-extrabold text-amber-600 tabular-nums">
                {driving.remainingFormatted}
              </span>
              <Leaf className="h-4 w-4 text-emerald-600 shrink-0" />
            </div>
            <p className="text-xs font-medium text-slate-500 tabular-nums truncate">
              {driving.remainingMiles.toLocaleString()} mi ({driving.remainingKm.toLocaleString()}{' '}
              km) • {driving.arrivalClock}
            </p>
          </div>

          {onSwitchToSimulation ? (
            <button
              type="button"
              onClick={() => {
                driving.stopDriving()
                onSwitchToSimulation()
              }}
              title="Switch to Route Simulation"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-bold shrink-0 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span className="hidden sm:inline">Simulate</span>
            </button>
          ) : (
            <div className="w-10 shrink-0" />
          )}
        </div>
      </div>
    </>
  )
}
