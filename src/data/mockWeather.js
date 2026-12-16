import { evaluateCheckpointRisk } from '../utils/riskUtils'

export const DASHBOARD_WEATHER_METRICS = [
  {
    id: 'wind',
    label: 'Peak Corridor Wind',
    value: '34 mph',
    sublabel: 'Gusts up to 46 mph on I-80W',
    status: 'Moderate Advisory',
    riskLevel: 'Moderate',
  },
  {
    id: 'rain',
    label: 'Rainfall Intensity',
    value: '0.42 in/hr',
    sublabel: 'Active squall line near Midwest hub',
    status: 'Wet Pavement',
    riskLevel: 'High',
  },
  {
    id: 'snow',
    label: 'Snowfall Rate',
    value: '1.6 in/hr',
    sublabel: 'High Plains & Mountain passes',
    status: 'Chain Advisory',
    riskLevel: 'High',
  },
  {
    id: 'temp',
    label: 'Corridor Temperature',
    value: '29 °F',
    sublabel: 'Black ice potential after 20:00',
    status: 'Sub-Freezing',
    riskLevel: 'Low',
  },
]

export const RISK_DISTRIBUTION_DATA = [
  { name: 'Low Risk', level: 'Low', count: 684, percentage: 53.3, fill: '#16A34A' },
  { name: 'Moderate Risk', level: 'Moderate', count: 382, percentage: 29.8, fill: '#CA8A04' },
  { name: 'High Risk', level: 'High', count: 158, percentage: 12.3, fill: '#EA580C' },
  { name: 'Severe Risk', level: 'Severe', count: 60, percentage: 4.6, fill: '#DC2626' },
]

function buildSummaryFromSegments(segments, loadWeight) {
  const maxWind = Math.max(...segments.map((s) => s.windSpeed))
  const maxRain = Math.max(...segments.map((s) => s.rainfall))
  const maxSnow = Math.max(...segments.map((s) => s.snowfall))

  const affectedSegments = segments.filter(
    (s) => s.riskLevel === 'High' || s.riskLevel === 'Severe' || s.riskLevel === 'No Travel'
  )

  const alerts = []
  if (maxWind >= 55 || (maxWind >= 45 && loadWeight > 30000)) {
    alerts.push({
      id: 'alt-wind',
      title: 'No-Travel Wind & Load Threshold Triggered',
      severity: 'No Travel',
      detail: `Gusts up to ${maxWind} mph with ${loadWeight.toLocaleString()} lb load exceed safe travel limits.`,
    })
  } else if (maxWind >= 35) {
    const escalated = maxWind >= 35 && maxWind < 45 && loadWeight > 40000
    alerts.push({
      id: 'alt-wind',
      title: escalated ? 'Severe Heavy-Load Crosswind Warning' : 'High Profile Crosswind Warning',
      severity: maxWind >= 45 || escalated ? 'Severe' : 'High',
      detail: `Sustained gusts reaching ${maxWind} mph (${loadWeight.toLocaleString()} lb load).`,
    })
  }

  if (maxSnow >= 1.0) {
    alerts.push({
      id: 'alt-snow',
      title: 'Winter Traction & Visibility Advisory',
      severity: maxSnow > 3.0 ? 'No Travel' : maxSnow >= 2.0 ? 'Severe' : 'High',
      detail: `Snowfall rate peaking at ${maxSnow} in/hr along elevated corridor segments.`,
    })
  }

  if (maxRain >= 0.25) {
    alerts.push({
      id: 'alt-rain',
      title: 'Heavy Squall Line Precipitation',
      severity: maxRain > 1.0 ? 'No Travel' : maxRain >= 0.5 ? 'Severe' : 'High',
      detail: `Localized rainfall up to ${maxRain} in/hr causing hydroplaning risk.`,
    })
  }

  if (alerts.length === 0) {
    alerts.push({
      id: 'alt-clear',
      title: 'Corridor Conditions Nominal',
      severity: 'Low',
      detail: 'No elevated wind, rain, or snow hazards projected in this window.',
    })
  }

  return {
    maxWind,
    avgWind: Math.round(segments.reduce((a, b) => a + b.windSpeed, 0) / Math.max(1, segments.length)),
    maxRain,
    maxSnow,
    affectedCount: affectedSegments.length,
    affectedSegments,
    alerts,
  }
}

/**
 * Computes weather intelligence snapshot for any forecast hour offset (0..48h)
 * along the currently selected route corridor.
 * Uses real Open-Meteo hourly timeline data when present from Django REST API.
 */
export function buildForecastSnapshot(analysis, forecastHour, selectedRouteId) {
  const hour = Math.min(48, Math.max(0, Number(forecastHour) || 0))
  const loadWeight = Number(analysis?.query?.loadWeight) || 42000
  const baseRoute =
    analysis?.routes?.find((r) => r.id === selectedRouteId) ||
    analysis?.routes?.find((r) => r.id === analysis?.recommendedRouteId) ||
    analysis?.routes?.[0]

  // Prefer real Open-Meteo 0-48h hourly timeline returned by Django backend
  const timelineSegments = baseRoute?.forecastTimeline?.segments
  if (Array.isArray(timelineSegments) && timelineSegments.length > 0) {
    const segments = timelineSegments.map((seg) => {
      const h = seg.hourly?.[hour] || seg.hourly?.[0] || { w: 12, r: 0, s: 0, lvl: 'Low' }
      const intensity = Math.min(1.3, Math.max(0.1, h.w / 45 + h.r * 0.8 + h.s * 0.35))
      return {
        id: seg.id,
        positions: seg.positions,
        midpoint: seg.midpoint,
        mileMarker: seg.mileMarker,
        intensity: Number(intensity.toFixed(2)),
        windSpeed: h.w,
        rainfall: h.r,
        snowfall: h.s,
        riskLevel: h.lvl,
      }
    })
    return {
      forecastHour: hour,
      segments,
      summary: buildSummaryFromSegments(segments, loadWeight),
    }
  }

  // Offline fallback simulation when inspecting local pre-seeded routes
  const routeRiskMultiplier =
    baseRoute?.id === 'route-b' ? 0.56 : baseRoute?.id === 'route-c' ? 0.85 : 1.12

  const polyline = baseRoute?.polyline || [
    [41.8781, -87.6298],
    [41.5, -90.5],
    [41.25, -95.93],
    [40.6, -100.8],
    [39.7392, -104.9903],
  ]

  const waveCenter = 0.25 + (hour / 48) * 0.55
  const stormPeakFactor = (0.85 + Math.sin((hour / 48) * Math.PI) * 0.55) * routeRiskMultiplier

  const segments = []
  for (let i = 0; i < polyline.length - 1; i++) {
    const progress = (i + 0.5) / (polyline.length - 1)
    const distFromWave = Math.abs(progress - waveCenter)
    const intensity = Math.exp(-Math.pow(distFromWave / 0.19, 2)) * stormPeakFactor

    const windSpeed = Math.round(14 + intensity * 42)
    const rainfall = Number((intensity * 0.62).toFixed(2))
    const snowfall = Number((intensity > 0.65 ? (intensity - 0.52) * 3.4 : 0).toFixed(2))

    const { riskLevel } = evaluateCheckpointRisk({
      windSpeed,
      rainfall,
      snowfall,
      loadWeight,
    })

    segments.push({
      id: `seg-${i}`,
      positions: [polyline[i], polyline[i + 1]],
      midpoint: [
        (polyline[i][0] + polyline[i + 1][0]) / 2,
        (polyline[i][1] + polyline[i + 1][1]) / 2,
      ],
      mileMarker: Math.round(progress * (baseRoute?.distanceMiles || 1000)),
      intensity: Number(intensity.toFixed(2)),
      windSpeed,
      rainfall,
      snowfall,
      riskLevel,
    })
  }

  return {
    forecastHour: hour,
    segments,
    summary: buildSummaryFromSegments(segments, loadWeight),
  }
}
