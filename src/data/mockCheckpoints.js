import { interpolateAlongPolyline } from '../utils/routeGeometry.js'
import { addHoursToDateTime, evaluateCheckpointRisk } from '../utils/riskUtils.js'

const CORRIDOR_WAYPOINT_NAMES = [
  'Joliet Junction',
  'Davenport Crossing',
  'Des Moines Milepost',
  'Omaha Ridge',
  'Lincoln Plains',
  'Grand Island Sector',
  'North Platte Pass',
  'Ogallala Corridor',
  'Sidney Summit',
  'Cheyenne Gap',
  'Fort Morgan Stretch',
  'Topeka Valley',
  'Salina Plains',
  'Hays Station',
  'Colby Basin',
  'Limon Divide',
  'Wichita Junction',
  'Tulsa Turnpike',
  'Amarillo Mesa',
  'Flagstaff Grade',
  'Knoxville Ridge',
  'Birmingham Bypass',
  'Shreveport Corridor',
  'Erie Shoreway',
  'Syracuse Pass',
  'Bozeman Crest',
  'Missoula Grade',
  'Snoqualmie Approach',
]

function deterministicNoise(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

/**
 * Samples weather checkpoints at exact 10 / 25 / 50 mile intervals along the route
 * using the truck's estimated arrival time at each milepost and applying exact
 * Wind / Rain / Snow thresholds + Load Weight escalation rules.
 */
export function generateCheckpointsForRoute({
  routeId,
  polyline,
  totalDistance,
  estimatedHours,
  samplingInterval,
  departureDate,
  departureTime,
  loadWeight,
  weatherSeverityBias,
}) {
  const interval = Number(samplingInterval) || 25
  const sampleDistances = []
  for (let d = interval; d < totalDistance; d += interval) {
    sampleDistances.push(d)
  }
  if (sampleDistances.length === 0) {
    sampleDistances.push(Math.max(1, Math.round(totalDistance / 2)))
  }

  const checkpoints = []
  const routeSeed = routeId === 'route-a' ? 17 : routeId === 'route-b' ? 43 : 89

  for (let idx = 0; idx < sampleDistances.length; idx++) {
    const distanceMiles = sampleDistances[idx]
    const progress = distanceMiles / totalDistance
    const arrivalOffsetHrs = estimatedHours * progress
    const coords = interpolateAlongPolyline(polyline, progress)

    const n1 = deterministicNoise(routeSeed + (idx + 1) * 3.1)
    const n2 = deterministicNoise(routeSeed * 2 + (idx + 1) * 5.7)
    const n3 = deterministicNoise(routeSeed * 3 + (idx + 1) * 7.3)

    // Weather front pockets modulated by arrival time & route corridor exposure
    const frontIntensity = Math.exp(-Math.pow((progress - 0.52) / 0.23, 2))
    const secondaryPocket = Math.exp(-Math.pow((progress - 0.78) / 0.14, 2)) * 0.65
    const baseHazard = (frontIntensity * 54 + secondaryPocket * 32 + n1 * 18) * weatherSeverityBias

    const windSpeed = Math.round(
      Math.max(8, Math.min(64, (11 + baseHazard * 0.54 + n2 * 10) * (routeId === 'route-b' ? 0.68 : 1)))
    )
    const rainfall = Number(
      Math.max(
        0,
        ((baseHazard > 28 ? (baseHazard - 22) * 0.018 : n3 * 0.09) * (routeId === 'route-b' ? 0.5 : 1)).toFixed(2)
      )
    )
    const snowfall = Number(
      Math.max(
        0,
        (baseHazard > 46 ? (baseHazard - 40) * 0.075 : n1 > 0.82 && baseHazard > 28 ? 0.4 : 0) *
          (routeId === 'route-b' ? 0.4 : 1)
      ).toFixed(2)
    )

    const { riskLevel, riskScore, ruleTrigger } = evaluateCheckpointRisk({
      windSpeed,
      rainfall,
      snowfall,
      loadWeight,
    })

    const nameIndex = ((idx + 1) * 3 + routeSeed) % CORRIDOR_WAYPOINT_NAMES.length
    const locationName = `${CORRIDOR_WAYPOINT_NAMES[nameIndex]} (MP ${distanceMiles})`

    checkpoints.push({
      id: `${routeId}-cp-${idx + 1}`,
      name: locationName,
      shortName: CORRIDOR_WAYPOINT_NAMES[nameIndex],
      lat: coords[0],
      lng: coords[1],
      distanceMiles,
      arrivalTime: addHoursToDateTime(departureDate, departureTime, arrivalOffsetHrs),
      arrivalOffsetHours: Number(arrivalOffsetHrs.toFixed(1)),
      windSpeed,
      rainfall,
      snowfall,
      temperatureF: Math.round(38 - snowfall * 5 - frontIntensity * 9 + n3 * 14),
      visibilityMiles: Number(Math.max(0.5, 10 - snowfall * 2.1 - rainfall * 3.2).toFixed(1)),
      riskScore,
      riskLevel,
      ruleTrigger,
    })
  }

  return checkpoints
}
