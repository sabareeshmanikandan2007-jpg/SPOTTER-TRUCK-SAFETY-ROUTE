function resolveApiBase() {
  const raw = (import.meta.env.VITE_API_BASE_URL || '').trim()
  if (!raw) return '/api'
  const cleaned = raw.replace(/\/+$/, '')
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`
}

const API_BASE = resolveApiBase()

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    const err = new Error(
      data?.detail ||
        data?.destination ||
        data?.origin ||
        `API error (${response.status})`
    )
    err.status = response.status
    err.data = data
    throw err
  }

  return data
}

export function checkApiHealth() {
  return requestJson('/health/')
}

export function analyzeRoutesApi(payload) {
  return requestJson('/routes/analyze/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchTripsApi() {
  return requestJson('/trips/')
}

export function fetchTripDetailApi(tripCode) {
  return requestJson(`/trips/${encodeURIComponent(tripCode)}/`)
}

export function fetchWeatherOverviewApi({ lat, lng, label }) {
  const params = new URLSearchParams({
    lat: String(lat ?? 11.0168),
    lng: String(lng ?? 76.9558),
    label: label || 'Corridor Hub',
  })
  return requestJson(`/weather/overview/?${params.toString()}`)
}

export function getRadarTileUrl(layer) {
  return `${API_BASE}/weather/radar/${layer}/{z}/{x}/{y}.png`
}
