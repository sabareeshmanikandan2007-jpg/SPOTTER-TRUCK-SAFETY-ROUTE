import { FREIGHT_LOCATIONS, findLocationByName } from './mockLocations.js'
import { generateCheckpointsForRoute } from './mockCheckpoints.js'
import { buildCorridorPolyline, calculatePolylineMiles } from '../utils/routeGeometry.js'
import {
  classifyRiskScore,
  compareRoutesForRecommendation,
  formatDuration,
} from '../utils/riskUtils.js'

export const DASHBOARD_KPIS = [
  {
    id: 'routes-analyzed',
    label: 'Routes Analyzed',
    value: '1,284',
    change: '+12.4%',
    changeLabel: 'vs last 7 days',
    trend: 'up',
    tone: 'navy',
    sparkline: [38, 44, 41, 52, 60, 58, 72],
  },
  {
    id: 'safe-routes',
    label: 'Safe Routes',
    value: '1,092',
    change: '85.0%',
    changeLabel: 'dispatch clearance',
    trend: 'up',
    tone: 'teal',
    sparkline: [68, 72, 70, 79, 82, 84, 85],
  },
  {
    id: 'weather-alerts',
    label: 'Weather Alerts',
    value: '19',
    change: '-3 alerts',
    changeLabel: 'since 06:00 CST',
    trend: 'down',
    tone: 'amber',
    sparkline: [29, 26, 28, 24, 22, 21, 19],
  },
  {
    id: 'avg-travel-risk',
    label: 'Average Travel Risk',
    value: '24',
    unit: '/ 100',
    change: '-6.1%',
    changeLabel: 'Low-Moderate band',
    trend: 'down',
    tone: 'emerald',
    sparkline: [34, 31, 30, 28, 27, 25, 24],
  },
]

export const RECENT_ROUTE_ACTIVITY = [
  {
    id: 'TRP-9042',
    origin: 'Chicago, IL',
    destination: 'Denver, CO',
    departureDate: '2026-12-16',
    departureTime: '08:30',
    departureDisplay: 'Today, 08:30 AM',
    distance: '1,038 mi',
    duration: '15h 45m',
    riskLevel: 'Low',
    status: 'Recommended Cleared',
    loadWeight: 42000,
    samplingInterval: 25,
    selectedRouteId: 'route-b',
  },
  {
    id: 'TRP-9041',
    origin: 'Seattle, WA',
    destination: 'Salt Lake City, UT',
    departureDate: '2026-12-16',
    departureTime: '07:15',
    departureDisplay: 'Today, 07:15 AM',
    distance: '856 mi',
    duration: '13h 20m',
    riskLevel: 'High',
    status: 'Rerouted via I-84',
    loadWeight: 36500,
    samplingInterval: 25,
    selectedRouteId: 'route-b',
  },
  {
    id: 'TRP-9040',
    origin: 'Detroit, MI',
    destination: 'Buffalo, NY',
    departureDate: '2026-12-16',
    departureTime: '06:00',
    departureDisplay: 'Today, 06:00 AM',
    distance: '268 mi',
    duration: '4h 35m',
    riskLevel: 'Severe',
    status: 'Weather Hold Advisory',
    loadWeight: 19500,
    samplingInterval: 10,
    selectedRouteId: 'route-b',
  },
  {
    id: 'TRP-9039',
    origin: 'Dallas, TX',
    destination: 'Atlanta, GA',
    departureDate: '2026-12-16',
    departureTime: '05:45',
    departureDisplay: 'Today, 05:45 AM',
    distance: '795 mi',
    duration: '11h 50m',
    riskLevel: 'Moderate',
    status: 'In Transit',
    loadWeight: 48000,
    samplingInterval: 25,
    selectedRouteId: 'route-b',
  },
  {
    id: 'TRP-9038',
    origin: 'Los Angeles, CA',
    destination: 'Phoenix, AZ',
    departureDate: '2026-12-15',
    departureTime: '22:30',
    departureDisplay: 'Dec 15, 10:30 PM',
    distance: '374 mi',
    duration: '5h 40m',
    riskLevel: 'Low',
    status: 'Completed',
    loadWeight: 44000,
    samplingInterval: 50,
    selectedRouteId: 'route-a',
  },
]

export const TRIP_HISTORY_RECORDS = [
  {
    id: 'TRP-9042',
    origin: 'Chicago, IL',
    destination: 'Denver, CO',
    date: '2026-12-16',
    departureTime: '08:30',
    loadWeight: 42000,
    selectedRoute: 'Route B – Safest Route',
    selectedRouteId: 'route-b',
    weatherRisk: 'Low',
    riskScore: 21,
    duration: '15h 45m',
    distanceMiles: 1038,
    samplingInterval: 25,
  },
  {
    id: 'TRP-9041',
    origin: 'Seattle, WA',
    destination: 'Salt Lake City, UT',
    date: '2026-12-16',
    departureTime: '07:15',
    loadWeight: 36500,
    selectedRoute: 'Route B – Safest Route',
    selectedRouteId: 'route-b',
    weatherRisk: 'High',
    riskScore: 49,
    duration: '13h 20m',
    distanceMiles: 856,
    samplingInterval: 25,
  },
  {
    id: 'TRP-9040',
    origin: 'Detroit, MI',
    destination: 'Buffalo, NY',
    date: '2026-12-16',
    departureTime: '06:00',
    loadWeight: 19500,
    selectedRoute: 'Route C – Alternative Route',
    selectedRouteId: 'route-c',
    weatherRisk: 'Severe',
    riskScore: 71,
    duration: '4h 50m',
    distanceMiles: 274,
    samplingInterval: 10,
  },
  {
    id: 'TRP-9039',
    origin: 'Dallas, TX',
    destination: 'Atlanta, GA',
    date: '2026-12-16',
    departureTime: '05:45',
    loadWeight: 48000,
    selectedRoute: 'Route B – Safest Route',
    selectedRouteId: 'route-b',
    weatherRisk: 'Moderate',
    riskScore: 31,
    duration: '11h 50m',
    distanceMiles: 795,
    samplingInterval: 25,
  },
  {
    id: 'TRP-9038',
    origin: 'Los Angeles, CA',
    destination: 'Phoenix, AZ',
    date: '2026-12-15',
    departureTime: '22:30',
    loadWeight: 44000,
    selectedRoute: 'Route A – Fastest Route',
    selectedRouteId: 'route-a',
    weatherRisk: 'Low',
    riskScore: 14,
    duration: '5h 40m',
    distanceMiles: 374,
    samplingInterval: 50,
  },
  {
    id: 'TRP-9037',
    origin: 'Minneapolis, MN',
    destination: 'Omaha, NE',
    date: '2026-12-15',
    departureTime: '17:00',
    loadWeight: 52000,
    selectedRoute: 'Route B – Safest Route',
    selectedRouteId: 'route-b',
    weatherRisk: 'High',
    riskScore: 54,
    duration: '6h 35m',
    distanceMiles: 398,
    samplingInterval: 10,
  },
  {
    id: 'TRP-9036',
    origin: 'Newark, NJ',
    destination: 'Detroit, MI',
    date: '2026-12-15',
    departureTime: '14:15',
    loadWeight: 39000,
    selectedRoute: 'Route B – Safest Route',
    selectedRouteId: 'route-b',
    weatherRisk: 'Moderate',
    riskScore: 34,
    duration: '9h 45m',
    distanceMiles: 625,
    samplingInterval: 25,
  },
  {
    id: 'TRP-9035',
    origin: 'Houston, TX',
    destination: 'Memphis, TN',
    date: '2026-12-15',
    departureTime: '11:00',
    loadWeight: 46500,
    selectedRoute: 'Route A – Fastest Route',
    selectedRouteId: 'route-a',
    weatherRisk: 'Low',
    riskScore: 18,
    duration: '8h 55m',
    distanceMiles: 586,
    samplingInterval: 25,
  },
  {
    id: 'TRP-9034',
    origin: 'Kansas City, MO',
    destination: 'Cheyenne, WY',
    date: '2026-12-14',
    departureTime: '19:40',
    loadWeight: 21000,
    selectedRoute: 'Route B – Safest Route',
    selectedRouteId: 'route-b',
    weatherRisk: 'Severe',
    riskScore: 68,
    duration: '10h 30m',
    distanceMiles: 688,
    samplingInterval: 10,
  },
  {
    id: 'TRP-9033',
    origin: 'Albuquerque, NM',
    destination: 'Dallas, TX',
    date: '2026-12-14',
    departureTime: '13:20',
    loadWeight: 41000,
    selectedRoute: 'Route A – Fastest Route',
    selectedRouteId: 'route-a',
    weatherRisk: 'Low',
    riskScore: 16,
    duration: '9h 35m',
    distanceMiles: 644,
    samplingInterval: 50,
  },
  {
    id: 'TRP-9032',
    origin: 'Denver, CO',
    destination: 'Salt Lake City, UT',
    date: '2026-12-14',
    departureTime: '06:30',
    loadWeight: 54000,
    selectedRoute: 'Route C – Alternative Route',
    selectedRouteId: 'route-c',
    weatherRisk: 'No Travel',
    riskScore: 87,
    duration: '9h 25m',
    distanceMiles: 562,
    samplingInterval: 10,
  },
  {
    id: 'TRP-9031',
    origin: 'Atlanta, GA',
    destination: 'Memphis, TN',
    date: '2026-12-13',
    departureTime: '15:10',
    loadWeight: 38000,
    selectedRoute: 'Route A – Fastest Route',
    selectedRouteId: 'route-a',
    weatherRisk: 'Low',
    riskScore: 15,
    duration: '6h 10m',
    distanceMiles: 392,
    samplingInterval: 25,
  },
]

function summarizeRiskMiles(checkpoints, totalDistance, samplingInterval) {
  const counts = {
    Low: 0,
    Moderate: 0,
    High: 0,
    Severe: 0,
    'No Travel': 0,
  }

  checkpoints.forEach((cp) => {
    counts[cp.riskLevel] = (counts[cp.riskLevel] || 0) + 1
  })

  const totalCp = checkpoints.length || 1
  const lowMiles = Math.round((counts.Low / totalCp) * totalDistance)
  const modMiles = Math.round((counts.Moderate / totalCp) * totalDistance)
  const highMiles = Math.round((counts.High / totalCp) * totalDistance)
  const severeMiles = Math.round((counts.Severe / totalCp) * totalDistance)
  const noTravelMiles =
    counts['No Travel'] > 0
      ? Math.max(samplingInterval || 10, totalDistance - (lowMiles + modMiles + highMiles + severeMiles))
      : 0

  const avgScore = Math.round(
    checkpoints.reduce((sum, cp) => sum + cp.riskScore, 0) / totalCp
  )

  return {
    lowMiles,
    moderateMiles: modMiles,
    highMiles,
    severeMiles,
    noTravelMiles,
    avgRiskScore: avgScore,
    riskLevel: classifyRiskScore(avgScore),
  }
}

export function resolveLocationObject(nameOrLocation, fallbackIndex = 0) {
  if (nameOrLocation && typeof nameOrLocation === 'object' && nameOrLocation.lat) {
    return nameOrLocation
  }
  const found = findLocationByName(nameOrLocation)
  if (found) return found
  const fallback = FREIGHT_LOCATIONS[fallbackIndex % FREIGHT_LOCATIONS.length]
  return {
    ...fallback,
    name: nameOrLocation || fallback.name,
  }
}

/**
 * Generates a complete Django-REST-ready route analysis payload with 3 distinct routes:
 * - Route A: Fastest Route (direct corridor, higher weather exposure)
 * - Route B: Safest Route (recommended, slight detour avoiding storm core)
 * - Route C: Alternative Route (southern/alternate bypass, balanced trade-off)
 */
export function generateRouteAnalysis(params) {
  const originLoc = resolveLocationObject(params.origin, 0)
  const destLoc = resolveLocationObject(params.destination, 1)
  const departureDate = params.departureDate || '2026-12-16'
  const departureTime = params.departureTime || '08:30'
  const loadWeight = Number(params.loadWeight) || 42000
  const samplingInterval = Number(params.samplingInterval) || 25

  const routeConfigs = [
    {
      id: 'route-a',
      code: 'Route A',
      title: 'Route A – Fastest Route',
      shortTitle: 'Fastest Route',
      corridorName: 'Direct Primary Interstate Corridor',
      color: '#2563EB', // Distinct Crisp Blue for Fastest
      offsetRatio: 0.03,
      speedMph: 64,
      weatherSeverityBias: 1.28,
      statusText: 'Fastest ETA • Direct Corridor',
    },
    {
      id: 'route-b',
      code: 'Route B',
      title: 'Route B – Safest Corridor',
      shortTitle: 'Safest Corridor',
      corridorName: 'Spotter Weather-Shielded Corridor',
      color: '#14B8A6', // Spotter Teal for Shielded Corridor
      offsetRatio: -0.15,
      speedMph: 61,
      weatherSeverityBias: 0.58,
      statusText: 'Weather-Shielded Detour',
    },
    {
      id: 'route-c',
      code: 'Route C',
      title: 'Route C – Alternative Route',
      shortTitle: 'Alternative Route',
      corridorName: 'Secondary Freight Bypass',
      color: '#8B5CF6', // Distinct Indigo/Violet for Alternative
      offsetRatio: 0.21,
      speedMph: 58,
      weatherSeverityBias: 0.94,
      statusText: 'Secondary Freight Bypass',
    },
  ]

  const evaluatedRoutes = routeConfigs.map((cfg) => {
    const polyline = buildCorridorPolyline(originLoc, destLoc, cfg.offsetRatio, 26)
    const rawMiles = calculatePolylineMiles(polyline)
    const distanceMiles =
      cfg.id === 'route-a'
        ? rawMiles
        : cfg.id === 'route-b'
        ? Math.round(rawMiles * 1.05)
        : Math.round(rawMiles * 1.11)

    const estimatedHours = Number((distanceMiles / cfg.speedMph).toFixed(2))
    const checkpoints = generateCheckpointsForRoute({
      routeId: cfg.id,
      polyline,
      totalDistance: distanceMiles,
      estimatedHours,
      samplingInterval,
      departureDate,
      departureTime,
      loadWeight,
      weatherSeverityBias: cfg.weatherSeverityBias,
    })

    const summary = summarizeRiskMiles(checkpoints, distanceMiles, samplingInterval)

    return {
      ...cfg,
      distanceMiles,
      estimatedHours,
      durationFormatted: formatDuration(estimatedHours),
      polyline,
      checkpoints,
      checkpointCount: checkpoints.length,
      ...summary,
    }
  })

  // Dynamically rank routes using the 4-tier recommendation priority:
  // 1. Fewest No-Travel/Severe miles -> 2. Fewest High miles -> 3. Lowest avg risk -> 4. Shortest travel time
  const rankedRoutes = [...evaluatedRoutes].sort(compareRoutesForRecommendation)
  const recommendedRouteId = rankedRoutes[0].id

  const routes = evaluatedRoutes.map((route) => {
    const isRecommended = route.id === recommendedRouteId
    return {
      ...route,
      recommended: isRecommended,
      statusText: isRecommended
        ? 'Recommended • Optimal Safety & ETA Balance'
        : route.statusText,
    }
  })

  return {
    analysisId: `ANL-${Math.floor(10000 + Math.random() * 89999)}`,
    createdAt: new Date().toISOString(),
    query: {
      origin: originLoc.name,
      destination: destLoc.name,
      originCoords: [originLoc.lat, originLoc.lng],
      destinationCoords: [destLoc.lat, destLoc.lng],
      originHub: originLoc.hub,
      destinationHub: destLoc.hub,
      departureDate,
      departureTime,
      loadWeight,
      samplingInterval,
    },
    recommendedRouteId,
    routes,
  }
}

export const DEFAULT_ANALYSIS = generateRouteAnalysis({
  origin: 'Chicago, IL',
  destination: 'Denver, CO',
  departureDate: '2026-12-16',
  departureTime: '08:30',
  loadWeight: 42000,
  samplingInterval: 25,
})
