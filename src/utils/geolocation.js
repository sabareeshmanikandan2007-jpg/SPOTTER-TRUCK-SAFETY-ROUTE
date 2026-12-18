import { haversineMiles } from './routeGeometry'

/**
 * Prompts the browser for current GPS location (triggers native "Know your location" permission dialog)
 * and reverse-geocodes the coordinates into a readable neighborhood/city label.
 */
export async function requestBrowserLocation() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Geolocation is not supported by this browser.')
  }

  const position = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 60000,
    })
  })

  const lat = Number(position.coords.latitude.toFixed(5))
  const lng = Number(position.coords.longitude.toFixed(5))

  let label = `My Location (${lat.toFixed(3)}, ${lng.toFixed(3)})`
  let city = ''
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`
    )
    if (resp.ok) {
      const data = await resp.json()
      const addr = data?.address || {}
      const area =
        addr.suburb ||
        addr.neighbourhood ||
        addr.town ||
        addr.city_district ||
        addr.road ||
        ''
      city = addr.city || addr.town || addr.state_district || addr.county || ''
      const state = addr.state || ''
      const parts = [area, city, state].filter(Boolean)
      if (parts.length > 0) {
        label = `My Location (${parts.slice(0, 2).join(', ')})`
      }
    }
  } catch {
    // Keep coordinate-based label if reverse geocoding is rate-limited
  }

  return {
    coords: [lat, lng],
    label,
    city,
  }
}

export function isWithinCityRadius(coordsA, coordsB, maxMiles = 65) {
  if (!coordsA || !coordsB) return false
  return haversineMiles(coordsA[0], coordsA[1], coordsB[0], coordsB[1]) <= maxMiles
}
