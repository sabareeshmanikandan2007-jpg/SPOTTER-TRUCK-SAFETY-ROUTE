// Utilities for generating realistic highway corridor geometry & distance math

const EARTH_RADIUS_MILES = 3958.8

export function haversineMiles(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return EARTH_RADIUS_MILES * c
}

/**
 * Creates a natural curved polyline between origin and destination.
 * `lateralOffsetRatio` shifts the midpoint perpendicular to the corridor
 * so Route A (Fastest), Route B (Safest), and Route C (Alternative) follow distinct corridors.
 */
export function buildCorridorPolyline(origin, destination, lateralOffsetRatio = 0, segments = 24) {
  const lat1 = origin.lat
  const lng1 = origin.lng
  const lat2 = destination.lat
  const lng2 = destination.lng

  const dLat = lat2 - lat1
  const dLng = lng2 - lng1
  const length = Math.hypot(dLat, dLng) || 1

  // Perpendicular unit vector
  const perpLat = -dLng / length
  const perpLng = dLat / length

  const points = []
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    // Smooth sine arc peaking at midpoint + gentle S-wave for highway realism
    const arc = Math.sin(Math.PI * t) * lateralOffsetRatio * length
    const microWave = Math.sin(Math.PI * 3 * t) * 0.018 * length * (lateralOffsetRatio >= 0 ? 1 : -1)

    const lat = lat1 + dLat * t + perpLat * (arc + microWave)
    const lng = lng1 + dLng * t + perpLng * (arc + microWave)
    points.push([Number(lat.toFixed(4)), Number(lng.toFixed(4))])
  }
  return points
}

export function interpolateAlongPolyline(polyline, progress) {
  if (!polyline || polyline.length === 0) return [39.8283, -98.5795]
  if (progress <= 0) return polyline[0]
  if (progress >= 1) return polyline[polyline.length - 1]

  const scaled = progress * (polyline.length - 1)
  const idx = Math.floor(scaled)
  const frac = scaled - idx
  const p1 = polyline[idx]
  const p2 = polyline[Math.min(idx + 1, polyline.length - 1)]

  return [
    Number((p1[0] + (p2[0] - p1[0]) * frac).toFixed(4)),
    Number((p1[1] + (p2[1] - p1[1]) * frac).toFixed(4)),
  ]
}

export function calculatePolylineMiles(polyline) {
  let total = 0
  for (let i = 1; i < polyline.length; i++) {
    total += haversineMiles(polyline[i - 1][0], polyline[i - 1][1], polyline[i][0], polyline[i][1])
  }
  // Road winding multiplier ~1.08 over simplified polyline
  return Math.max(45, Math.round(total * 1.08))
}
