import { useCallback, useState } from 'react'
import { analyzeRoutesApi } from '../services/apiClient'
import { analyzeWithDirectOsrmFallback } from '../utils/osrmFallback'

/**
 * Calls the Django REST API `/api/routes/analyze/` endpoint (OSRM + Open-Meteo + PDF Risk Engine).
 * Falls back to direct OSRM road routing if the Django server is cold-starting or offline.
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
      if (err?.status && err.status >= 400 && err.status < 500) {
        setError(err.message)
        throw err
      }
      return await analyzeWithDirectOsrmFallback(formParams)
    } finally {
      setIsAnalyzing(false)
    }
  }, [])

  return { analyzeRoutes, isAnalyzing, error }
}
