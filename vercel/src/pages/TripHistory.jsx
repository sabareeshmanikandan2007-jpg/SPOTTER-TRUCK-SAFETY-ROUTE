import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  History,
  Search,
} from 'lucide-react'
import RiskBadge from '../components/common/RiskBadge'
import EmptyState from '../components/common/EmptyState'
import { useSpotter } from '../hooks/useSpotter'
import { formatWeight, getRiskMeta } from '../utils/riskUtils'

const PAGE_SIZE = 6

export default function TripHistory() {
  const navigate = useNavigate()
  const { tripHistory, loadTripAsAnalysis } = useSpotter()

  const [search, setSearch] = useState('')
  const [riskFilter, setRiskFilter] = useState('All')
  const [routeFilter, setRouteFilter] = useState('All')
  const [sortConfig, setSortConfig] = useState({ key: 'date', dir: 'desc' })
  const [page, setPage] = useState(1)

  const filteredTrips = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tripHistory
      .filter((t) => {
        const matchesQuery =
          !q ||
          t.origin.toLowerCase().includes(q) ||
          t.destination.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          t.selectedRoute.toLowerCase().includes(q)

        const matchesRisk = riskFilter === 'All' || t.weatherRisk === riskFilter
        const matchesRoute =
          routeFilter === 'All' || t.selectedRoute.includes(routeFilter)

        return matchesQuery && matchesRisk && matchesRoute
      })
      .sort((a, b) => {
        const dir = sortConfig.dir === 'asc' ? 1 : -1
        if (sortConfig.key === 'loadWeight' || sortConfig.key === 'riskScore') {
          return (a[sortConfig.key] - b[sortConfig.key]) * dir
        }
        if (sortConfig.key === 'weatherRisk') {
          return (
            (getRiskMeta(a.weatherRisk).severityOrder -
              getRiskMeta(b.weatherRisk).severityOrder) *
            dir
          )
        }
        return String(a[sortConfig.key]).localeCompare(String(b[sortConfig.key])) * dir
      })
  }, [tripHistory, search, riskFilter, routeFilter, sortConfig])

  const totalPages = Math.max(1, Math.ceil(filteredTrips.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginatedTrips = filteredTrips.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  const handleViewTrip = async (trip) => {
    await loadTripAsAnalysis(trip)
    navigate('/route-results')
  }

  const resetFilters = () => {
    setSearch('')
    setRiskFilter('All')
    setRouteFilter('All')
    setPage(1)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#102A43]">Analyzed Trip History</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Audit historical route clearances, load weights, and weather risk outcomes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/plan-route')}
          className="inline-flex items-center gap-2 rounded-xl bg-[#102A43] hover:bg-[#163A5F] px-4 py-2.5 text-xs font-semibold text-white self-start cursor-pointer"
        >
          + Plan New Route
        </button>
      </div>

      {/* Search & Filters Card */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#14B8A6] px-3.5 py-2 flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search origin, destination, or trip ID..."
            className="w-full text-xs font-medium text-[#172B4D] bg-transparent outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={riskFilter}
            onChange={(e) => {
              setRiskFilter(e.target.value)
              setPage(1)
            }}
            aria-label="Filter by weather risk"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#102A43] outline-none focus:border-[#14B8A6] cursor-pointer"
          >
            <option value="All">All Risk Levels</option>
            <option value="Low">Low Risk</option>
            <option value="Moderate">Moderate Risk</option>
            <option value="High">High Risk</option>
            <option value="Severe">Severe Risk</option>
            <option value="No Travel">No Travel</option>
          </select>

          <select
            value={routeFilter}
            onChange={(e) => {
              setRouteFilter(e.target.value)
              setPage(1)
            }}
            aria-label="Filter by selected route"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#102A43] outline-none focus:border-[#14B8A6] cursor-pointer"
          >
            <option value="All">All Route Types</option>
            <option value="Route A">Route A – Fastest</option>
            <option value="Route B">Route B – Safest</option>
            <option value="Route C">Route C – Alternative</option>
          </select>

          {(search || riskFilter !== 'All' || routeFilter !== 'All') && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#14B8A6] hover:text-[#0D9488] px-2 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Table Card */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        {paginatedTrips.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={History}
              title="No matching trip records"
              description="No analyzed trips matched your current search or filter settings."
              actionLabel="Reset Filters"
              onAction={resetFilters}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Origin</th>
                    <th className="py-3 px-4">Destination</th>
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleSort('date')}
                        className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                      >
                        Date <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleSort('loadWeight')}
                        className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                      >
                        Load Weight <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Selected Route</th>
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleSort('weatherRisk')}
                        className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                      >
                        Weather Risk <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Travel Duration</th>
                    <th className="py-3 px-4 text-right">View Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {paginatedTrips.map((trip) => (
                    <tr key={trip.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-[#102A43] whitespace-nowrap">
                        <div>{trip.origin}</div>
                        <div className="text-[10px] font-normal text-slate-400">{trip.id}</div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#102A43] whitespace-nowrap">
                        {trip.destination}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap tabular-nums">
                        {trip.date}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium whitespace-nowrap tabular-nums">
                        {formatWeight(trip.loadWeight)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {trip.selectedRoute}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <RiskBadge level={trip.weatherRisk} />
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium whitespace-nowrap tabular-nums">
                        {trip.duration}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleViewTrip(trip)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#102A43] hover:border-[#14B8A6] hover:text-[#0D9488] transition-colors cursor-pointer"
                        >
                          View Details
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3 text-xs">
              <p className="text-slate-500">
                Showing{' '}
                <strong className="text-[#102A43]">
                  {(currentPage - 1) * PAGE_SIZE + 1}
                </strong>{' '}
                to{' '}
                <strong className="text-[#102A43]">
                  {Math.min(currentPage * PAGE_SIZE, filteredTrips.length)}
                </strong>{' '}
                of <strong className="text-[#102A43]">{filteredTrips.length}</strong> trips
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#102A43] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`h-8 w-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      pNum === currentPage
                        ? 'bg-[#102A43] text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {pNum}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#102A43] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </motion.div>
  )
}
