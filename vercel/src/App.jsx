import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { SpotterProvider } from './context/SpotterContext'
import DashboardLayout from './components/layout/DashboardLayout'
import LandingPage from './pages/LandingPage'
import Dashboard from './pages/Dashboard'
import PlanRoute from './pages/PlanRoute'
import RouteResults from './pages/RouteResults'
import WeatherIntelligence from './pages/WeatherIntelligence'
import RouteComparison from './pages/RouteComparison'
import TripHistory from './pages/TripHistory'
import Settings from './pages/Settings'

export default function App() {
  return (
    <SpotterProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />

          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/plan-route" element={<PlanRoute />} />
            <Route path="/route-results" element={<RouteResults />} />
            <Route path="/weather-intelligence" element={<WeatherIntelligence />} />
            <Route path="/route-comparison" element={<RouteComparison />} />
            <Route path="/trip-history" element={<TripHistory />} />
            <Route path="/settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SpotterProvider>
  )
}
