export const RISK_LEVELS = {
  LOW: 'Low',
  MODERATE: 'Moderate',
  HIGH: 'High',
  SEVERE: 'Severe',
  NO_TRAVEL: 'No Travel',
}

export const RISK_META = {
  Low: {
    label: 'Low Risk',
    shortLabel: 'Low',
    color: '#16A34A',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-200',
    dotClass: 'bg-emerald-500',
    barClass: 'bg-emerald-500',
    severityOrder: 1,
  },
  Moderate: {
    label: 'Moderate Risk',
    shortLabel: 'Moderate',
    color: '#CA8A04',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200',
    dotClass: 'bg-amber-500',
    barClass: 'bg-amber-400',
    severityOrder: 2,
  },
  High: {
    label: 'High Risk',
    shortLabel: 'High',
    color: '#EA580C',
    bgClass: 'bg-orange-50',
    textClass: 'text-orange-700',
    borderClass: 'border-orange-200',
    dotClass: 'bg-orange-500',
    barClass: 'bg-orange-500',
    severityOrder: 3,
  },
  Severe: {
    label: 'Severe Risk',
    shortLabel: 'Severe',
    color: '#DC2626',
    bgClass: 'bg-red-50',
    textClass: 'text-red-700',
    borderClass: 'border-red-200',
    dotClass: 'bg-red-600',
    barClass: 'bg-red-600',
    severityOrder: 4,
  },
  'No Travel': {
    label: 'No Travel',
    shortLabel: 'No Travel',
    color: '#7F1D1D',
    bgClass: 'bg-rose-950/10',
    textClass: 'text-rose-950',
    borderClass: 'border-rose-900/30',
    dotClass: 'bg-rose-950',
    barClass: 'bg-rose-900',
    severityOrder: 5,
  },
}

export function getRiskMeta(level) {
  return RISK_META[level] || RISK_META.Low
}

export function classifyWindRisk(windMph) {
  if (windMph >= 55) return 'No Travel'
  if (windMph >= 45) return 'Severe'
  if (windMph >= 35) return 'High'
  if (windMph >= 25) return 'Moderate'
  return 'Low'
}

export function classifyRainRisk(rainInPerHr) {
  if (rainInPerHr > 1.0) return 'No Travel'
  if (rainInPerHr >= 0.5) return 'Severe'
  if (rainInPerHr >= 0.25) return 'High'
  if (rainInPerHr >= 0.1) return 'Moderate'
  return 'Low'
}

export function classifySnowRisk(snowInPerHr) {
  if (snowInPerHr > 3.0) return 'No Travel'
  if (snowInPerHr >= 2.0) return 'Severe'
  if (snowInPerHr >= 1.0) return 'High'
  if (snowInPerHr >= 0.5) return 'Moderate'
  return 'Low'
}

export function applyLoadWeightRules(windMph, loadWeightLbs, weatherLevel) {
  const weight = Number(loadWeightLbs) || 0
  let finalLevel = weatherLevel

  // Load Rule 1: >= 55 mph -> No Travel for any load
  if (windMph >= 55) {
    return 'No Travel'
  }
  // Load Rule 2: 45-54 mph + > 30,000 lb -> No Travel
  if (windMph >= 45 && windMph < 55 && weight > 30000) {
    return 'No Travel'
  }
  // Load Rule 3: 35-44 mph + > 40,000 lb -> Severe (unless already No Travel)
  if (windMph >= 35 && windMph < 45 && weight > 40000) {
    if (getRiskMeta(finalLevel).severityOrder < getRiskMeta('Severe').severityOrder) {
      finalLevel = 'Severe'
    }
  }
  return finalLevel
}

/**
 * Classifies a checkpoint using the exact Wind/Rain/Snow thresholds
 * and Load Weight escalation rules from the specification.
 */
export function evaluateCheckpointRisk({ windSpeed, rainfall, snowfall, loadWeight }) {
  const windLevel = classifyWindRisk(windSpeed)
  const rainLevel = classifyRainRisk(rainfall)
  const snowLevel = classifySnowRisk(snowfall)

  const weatherLevel = [windLevel, rainLevel, snowLevel].reduce(
    (worst, curr) =>
      getRiskMeta(curr).severityOrder > getRiskMeta(worst).severityOrder ? curr : worst,
    'Low'
  )

  const riskLevel = applyLoadWeightRules(windSpeed, loadWeight, weatherLevel)

  const subRatio = Math.max(
    Math.min(1, windSpeed / 60),
    Math.min(1, rainfall / 1.1),
    Math.min(1, snowfall / 3.2)
  )

  const bandRanges = {
    Low: [8, 21],
    Moderate: [24, 41],
    High: [44, 64],
    Severe: [67, 84],
    'No Travel': [86, 98],
  }
  const [minScore, maxScore] = bandRanges[riskLevel] || [8, 21]
  const riskScore = Math.round(minScore + (maxScore - minScore) * subRatio)

  const ruleTrigger =
    riskLevel !== weatherLevel
      ? 'Load + Wind Rule'
      : windLevel === weatherLevel && windLevel !== 'Low'
      ? 'Wind'
      : rainLevel === weatherLevel && rainLevel !== 'Low'
      ? 'Rain'
      : snowLevel === weatherLevel && snowLevel !== 'Low'
      ? 'Snow'
      : 'Nominal'

  return {
    riskLevel,
    riskScore,
    ruleTrigger,
  }
}

export function classifyRiskScore(score) {
  if (score >= 85) return 'No Travel'
  if (score >= 65) return 'Severe'
  if (score >= 42) return 'High'
  if (score >= 22) return 'Moderate'
  return 'Low'
}

/**
 * Route Recommendation Priority:
 * 1. Fewest No Travel / Severe miles
 * 2. Fewest High miles
 * 3. Lowest average risk
 * 4. Shortest travel time
 */
export function compareRoutesForRecommendation(a, b) {
  const aNoTravel = a.noTravelMiles || 0
  const bNoTravel = b.noTravelMiles || 0
  if (aNoTravel !== bNoTravel) return aNoTravel - bNoTravel

  if (a.severeMiles !== b.severeMiles) return a.severeMiles - b.severeMiles
  if (a.highMiles !== b.highMiles) return a.highMiles - b.highMiles
  if (a.avgRiskScore !== b.avgRiskScore) return a.avgRiskScore - b.avgRiskScore
  return a.estimatedHours - b.estimatedHours
}

export function formatDuration(hoursDecimal) {
  const totalMinutes = Math.round(hoursDecimal * 60)
  const hrs = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60
  return `${hrs}h ${mins.toString().padStart(2, '0')}m`
}

export function formatWeight(lbs) {
  return `${Number(lbs).toLocaleString('en-US')} lb`
}

export function getLoadWeightProfile(weightLbs) {
  const weight = Number(weightLbs) || 40000
  if (weight > 40000) {
    return {
      label: 'Heavy Load (>40,000 lb): 35–44 mph → Severe • 45–54 mph → No Travel',
    }
  }
  if (weight > 30000) {
    return {
      label: 'Medium-Heavy Load (>30,000 lb): 45–54 mph wind → No Travel',
    }
  }
  return {
    label: 'Standard Load (≤30,000 lb): ≥55 mph wind → No Travel',
  }
}

export function addHoursToDateTime(dateStr, timeStr, offsetHours) {
  const base = new Date(`${dateStr}T${timeStr || '08:00'}:00`)
  if (Number.isNaN(base.getTime())) {
    return '+0h'
  }
  const target = new Date(base.getTime() + offsetHours * 3600 * 1000)
  return target.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
