import { useCallback, useState } from 'react'
import { generateRouteAnalysis } from '../data/mockRoutes'
import { analyzeRoutesApi } from '../services/apiClient'

/**
 * Calls the Django REST API `/api/routes/analyze/` endpoint (OSRM + Open-Meteo + PDF Risk Engine).
 * Falls back cleanly to local generation only if the backend server is unreachable.
 */
export function useRouteAnalysis() {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState(null)

  const analyzeRoutes = useCallback(async (formParams) => {
    setIsAnalyzing(true)
    setError(null)
    try {
      const apiResult = await analyzeRoutesApi(formParams)
      return apiResult
    } catch (err) {
      // Surface backend validation errors (400) directly to the user
      if (err?.status && err.status >= 400 && err.status < 500) {
        setError(err.message)
        throw err
      }
      // Graceful fallback when Django backend is offline (502/504/network error)
      const fallback = generateRouteAnalysis(formParams)
      return {
        ...fallback,
        source: 'local-fallback',
      }
    } finally {
      setIsAnalyzing(false)
    }
  }, [])

  return { analyzeRoutes, isAnalyzing, error }
}
