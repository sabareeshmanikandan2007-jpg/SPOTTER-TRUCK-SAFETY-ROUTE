import { resolveLocationObject, generateRouteAnalysis } from '../data/mockRoutes.js'
import { generateCheckpointsForRoute } from '../data/mockCheckpoints.js'
import {
  classifyRiskScore,
  compareRoutesForRecommendation,
  formatDuration,
} from './riskUtils.js'

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving'

function downsampleLatLng(coords, maxPoints = 300) {
  if (coords.length <= maxPoints) return coords
  const step = (coords.length - 1) / (maxPoints - 1)
  const out = []
  for (let i = 0; i < maxPoints - 1; i++) {
    out.push(coords[Math.round(i * step)])
  }
  out.push(coords[coords.length - 1])
  return out
}

function extractHighwayRef(osrmRoute, fallback) {
  const refs = []
  for (const leg of osrmRoute.legs || []) {
    for (const step of leg.steps || []) {
      const ref = (step.ref || '').split(';')[0].trim()
      if (ref && !refs.includes(ref)) {
        refs.push(ref)
        if (refs.length >= 3) break
      }
    }
    if (refs.length >= 3) break
  }
  return refs.length ? `via ${refs.join(' / ')}` : fallback
}

async function queryOsrmDirect(waypoints, alternatives = 3) {
  const coordStr = waypoints.map(([lat, lng]) => `${lng},${lat}`).join(';')
  const url = `${OSRM_BASE}/${coordStr}?alternatives=${alternatives > 1 ? '3' : 'false'}&overview=full&geometries=geojson&steps=true`
  const resp = await fetch(url)
  if (!resp.ok) return []
  const data = await resp.json()
  return data?.code === 'Ok' ? data.routes || [] : []
}

function summarizeMiles(checkpoints, totalDistance, samplingInterval) {
  const counts = { Low: 0, Moderate: 0, High: 0, Severe: 0, 'No Travel': 0 }
  checkpoints.forEach((cp) => {
    counts[cp.riskLevel] = (counts[cp.riskLevel] || 0) + 1
  })
  const totalCp = checkpoints.length || 1
  const lowMiles = Math.round((counts.Low / totalCp) * totalDistance)
  const moderateMiles = Math.round((counts.Moderate / totalCp) * totalDistance)
  const highMiles = Math.round((counts.High / totalCp) * totalDistance)
  const severeMiles = Math.round((counts.Severe / totalCp) * totalDistance)
  const noTravelMiles =
    counts['No Travel'] > 0
      ? Math.max(samplingInterval || 10, totalDistance - (lowMiles + moderateMiles + highMiles + severeMiles))
      : 0
  const avgRiskScore = Math.round(
    checkpoints.reduce((sum, cp) => sum + cp.riskScore, 0) / totalCp
  )
  return {
    lowMiles,
    moderateMiles,
    highMiles,
    severeMiles,
    noTravelMiles,
    avgRiskScore,
    riskLevel: classifyRiskScore(avgRiskScore),
  }
}

/**
 * Direct browser OSRM fallback so even if Django is cold-starting or offline,
 * the map renders real OpenStreetMap highway polylines rather than straight/curved arcs.
 */
export async function analyzeWithDirectOsrmFallback(params) {
  try {
    const baseOrigin = resolveLocationObject(params.origin, 0)
    const originLoc =
      Array.isArray(params.originCoords) && params.originCoords.length === 2
        ? {
            ...baseOrigin,
            name: params.origin,
            hub: 'Live GPS Location',
            lat: Number(params.originCoords[0]),
            lng: Number(params.originCoords[1]),
          }
        : baseOrigin
    const baseDest = resolveLocationObject(params.destination, 1)
    const destLoc =
      Array.isArray(params.destinationCoords) && params.destinationCoords.length === 2
        ? {
            ...baseDest,
            name: params.destination,
            lat: Number(params.destinationCoords[0]),
            lng: Number(params.destinationCoords[1]),
          }
        : baseDest
    const oPt = [originLoc.lat, originLoc.lng]
    const dPt = [destLoc.lat, destLoc.lng]

    const candidates = []
    const seen = new Set()
    const addCandidate = (raw, label) => {
      const coords = (raw.geometry?.coordinates || []).map(([lng, lat]) => [
        Number(lat.toFixed(5)),
        Number(lng.toFixed(5)),
      ])
      if (coords.length < 2) return
      const polyline = downsampleLatLng(coords, 300)
      const distanceMiles = Math.max(1, Math.round((raw.distance || 0) / 1609.344))
      const estimatedHours = Number((((raw.duration || 0) / 3600) * 1.08).toFixed(2))
      const mid = polyline[Math.floor(polyline.length / 2)]
      const sig = `${Math.round(distanceMiles / 15)}_${mid[0].toFixed(1)}_${mid[1].toFixed(1)}`
      if (seen.has(sig)) return
      seen.add(sig)
      candidates.push({
        polyline,
        distanceMiles,
        estimatedHours: Math.max(0.5, estimatedHours),
        corridorName: extractHighwayRef(raw, label),
      })
    }

    const primary = await queryOsrmDirect([oPt, dPt], 3)
    primary.forEach((r, idx) => addCandidate(r, `Primary Highway ${idx + 1}`))

    if (candidates.length < 3) {
      const dLat = dPt[0] - oPt[0]
      const dLng = dPt[1] - oPt[1]
      const len = Math.hypot(dLat, dLng) || 1
      const pLat = -dLng / len
      const pLng = dLat / len
      for (const [offset, label] of [
        [0.14, 'Northern Highway Corridor'],
        [-0.14, 'Southern Highway Corridor'],
        [0.22, 'Alternate Highway Bypass'],
      ]) {
        if (candidates.length >= 3) break
        const via = [
          Number(((oPt[0] + dPt[0]) / 2 + pLat * offset * len).toFixed(4)),
          Number(((oPt[1] + dPt[1]) / 2 + pLng * offset * len).toFixed(4)),
        ]
        const detours = await queryOsrmDirect([oPt, via, dPt], 1)
        if (detours[0]) addCandidate(detours[0], label)
      }
    }

    if (candidates.length === 0) {
      return generateRouteAnalysis(params)
    }

    while (candidates.length < 3) {
      candidates.push(candidates[candidates.length - 1])
    }

    candidates.sort((a, b) => a.estimatedHours - b.estimatedHours)
    const metaList = [
      { id: 'route-a', code: 'Route A', color: '#2563EB', bias: 1.25 },
      { id: 'route-b', code: 'Route B', color: '#14B8A6', bias: 0.6 },
      { id: 'route-c', code: 'Route C', color: '#8B5CF6', bias: 0.92 },
    ]

    const departureDate = params.departureDate || '2026-12-18'
    const departureTime = params.departureTime || '08:30'
    const loadWeight = Number(params.loadWeight) || 42000
    const samplingInterval = Number(params.samplingInterval) || 25

    const evaluated = candidates.slice(0, 3).map((road, idx) => {
      const m = metaList[idx]
      const checkpoints = generateCheckpointsForRoute({
        routeId: m.id,
        polyline: road.polyline,
        totalDistance: road.distanceMiles,
        estimatedHours: road.estimatedHours,
        samplingInterval,
        departureDate,
        departureTime,
        loadWeight,
        weatherSeverityBias: m.bias,
      })
      const summary = summarizeMiles(checkpoints, road.distanceMiles, samplingInterval)
      return {
        id: m.id,
        code: m.code,
        corridorName: road.corridorName,
        color: m.color,
        distanceMiles: road.distanceMiles,
        estimatedHours: road.estimatedHours,
        durationFormatted: formatDuration(road.estimatedHours),
        polyline: road.polyline,
        checkpoints,
        checkpointCount: checkpoints.length,
        ...summary,
      }
    })

    const ranked = [...evaluated].sort(compareRoutesForRecommendation)
    const recommendedId = ranked[0].id
    const fastestId = [...evaluated].sort((a, b) => a.estimatedHours - b.estimatedHours)[0].id

    const routes = evaluated.map((r) => {
      const isRec = r.id === recommendedId
      return {
        ...r,
        title: isRec
          ? `${r.code} – Safest Route`
          : r.id === fastestId
          ? `${r.code} – Fastest Route`
          : `${r.code} – Alternative Route`,
        shortTitle: isRec ? 'Safest Route' : r.id === fastestId ? 'Fastest Route' : 'Alternative Route',
        recommended: isRec,
        statusText: isRec ? 'Recommended • Optimal Safety & ETA Balance' : 'Alternative Highway Corridor',
      }
    })

    return {
      analysisId: `ANL-${Math.floor(10000 + Math.random() * 89999)}`,
      createdAt: new Date().toISOString(),
      source: 'osrm-direct-fallback',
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
      recommendedRouteId: recommendedId,
      routes,
    }
  } catch {
    return generateRouteAnalysis(params)
  }
}
