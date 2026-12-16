import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpDown, ExternalLink } from 'lucide-react'
import RiskBadge from '../common/RiskBadge'
import { useSpotter } from '../../hooks/useSpotter'
import { getRiskMeta } from '../../utils/riskUtils'

export default function RecentRoutes({ routes }) {
  const navigate = useNavigate()
  const { loadTripAsAnalysis } = useSpotter()
  const [sortConfig, setSortConfig] = useState({ key: 'departureDisplay', dir: 'asc' })

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  const sortedRoutes = useMemo(() => {
    const list = [...routes]
    list.sort((a, b) => {
      const dir = sortConfig.dir === 'asc' ? 1 : -1
      if (sortConfig.key === 'riskLevel') {
        return (
          (getRiskMeta(a.riskLevel).severityOrder - getRiskMeta(b.riskLevel).severityOrder) * dir
        )
      }
      if (sortConfig.key === 'distance') {
        return (parseInt(a.distance.replace(/,/g, ''), 10) - parseInt(b.distance.replace(/,/g, ''), 10)) * dir
      }
      return String(a[sortConfig.key]).localeCompare(String(b[sortConfig.key])) * dir
    })
    return list
  }, [routes, sortConfig])

  const handleViewDetails = async (route) => {
    await loadTripAsAnalysis(route)
    navigate('/route-results')
  }

  return (
    <div className="rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#102A43]">Recent Route Activity</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Latest corridors evaluated for weather exposure and load stability
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/trip-history')}
          className="text-xs font-semibold text-[#14B8A6] hover:text-[#0D9488] cursor-pointer"
        >
          View full history →
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => handleSort('origin')}
                  className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                >
                  Origin <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => handleSort('destination')}
                  className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                >
                  Destination <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-4">Departure Time</th>
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => handleSort('distance')}
                  className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                >
                  Distance <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-4">Est. Duration</th>
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => handleSort('riskLevel')}
                  className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                >
                  Risk Level <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-4">Route Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {sortedRoutes.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3.5 px-4 font-semibold text-[#102A43] whitespace-nowrap">
                  {item.origin}
                </td>
                <td className="py-3.5 px-4 font-semibold text-[#102A43] whitespace-nowrap">
                  {item.destination}
                </td>
                <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                  {item.departureDisplay}
                </td>
                <td className="py-3.5 px-4 text-slate-700 font-medium tabular-nums whitespace-nowrap">
                  {item.distance}
                </td>
                <td className="py-3.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                  {item.duration}
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <RiskBadge level={item.riskLevel} />
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                    {item.status}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleViewDetails(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#102A43] hover:border-[#14B8A6] hover:text-[#0D9488] transition-colors cursor-pointer"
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
    </div>
  )
}
