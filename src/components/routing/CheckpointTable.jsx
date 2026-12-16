import { useMemo, useState } from 'react'
import { ArrowUpDown, MapPin } from 'lucide-react'
import RiskBadge from '../common/RiskBadge'
import EmptyState from '../common/EmptyState'
import { getRiskMeta } from '../../utils/riskUtils'

const RISK_FILTERS = ['All', 'Low', 'Moderate', 'High', 'Severe', 'No Travel']

export default function CheckpointTable({
  checkpoints,
  routeTitle,
  onSelectCheckpoint,
  selectedCheckpointId,
}) {
  const [activeFilter, setActiveFilter] = useState('All')
  const [sortConfig, setSortConfig] = useState({ key: 'distanceMiles', dir: 'asc' })

  const counts = useMemo(() => {
    const map = { All: checkpoints.length, Low: 0, Moderate: 0, High: 0, Severe: 0, 'No Travel': 0 }
    checkpoints.forEach((cp) => {
      map[cp.riskLevel] = (map[cp.riskLevel] || 0) + 1
    })
    return map
  }, [checkpoints])

  const filteredAndSorted = useMemo(() => {
    const filtered =
      activeFilter === 'All'
        ? checkpoints
        : checkpoints.filter((cp) => cp.riskLevel === activeFilter)

    return [...filtered].sort((a, b) => {
      const dir = sortConfig.dir === 'asc' ? 1 : -1
      if (sortConfig.key === 'riskLevel') {
        return (
          (getRiskMeta(a.riskLevel).severityOrder - getRiskMeta(b.riskLevel).severityOrder) * dir
        )
      }
      if (typeof a[sortConfig.key] === 'number') {
        return (a[sortConfig.key] - b[sortConfig.key]) * dir
      }
      return String(a[sortConfig.key]).localeCompare(String(b[sortConfig.key])) * dir
    })
  }, [checkpoints, activeFilter, sortConfig])

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#102A43]">Weather Checkpoints — {routeTitle}</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any checkpoint row to locate and inspect it on the corridor map
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {RISK_FILTERS.map((filter) => {
            const active = activeFilter === filter
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#102A43] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <span>{filter}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  {counts[filter] || 0}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {filteredAndSorted.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={MapPin}
            title={`No ${activeFilter} risk checkpoints on this route`}
            description="This corridor has zero segments matching the selected weather severity threshold."
            actionLabel="Show All Checkpoints"
            onAction={() => setActiveFilter('All')}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Checkpoint</th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort('distanceMiles')}
                    className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                  >
                    Distance <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 px-4">Estimated Arrival Time</th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort('windSpeed')}
                    className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                  >
                    Wind Speed <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort('rainfall')}
                    className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                  >
                    Rainfall <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort('snowfall')}
                    className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                  >
                    Snowfall <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort('riskLevel')}
                    className="inline-flex items-center gap-1 hover:text-[#102A43] cursor-pointer"
                  >
                    Risk Level <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredAndSorted.map((cp) => {
                const isSelected = selectedCheckpointId === cp.id
                return (
                  <tr
                    key={cp.id}
                    onClick={() => onSelectCheckpoint?.(cp)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#14B8A6]/10' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-3 px-4 font-semibold text-[#102A43] whitespace-nowrap">
                      {cp.name}
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium tabular-nums whitespace-nowrap">
                      {cp.distanceMiles} mi
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{cp.arrivalTime}</td>
                    <td className="py-3 px-4 text-slate-700 font-medium tabular-nums whitespace-nowrap">
                      {cp.windSpeed} mph
                    </td>
                    <td className="py-3 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                      {cp.rainfall} in/hr
                    </td>
                    <td className="py-3 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                      {cp.snowfall} in/hr
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <RiskBadge level={cp.riskLevel} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
