import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts'

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null
  const item = payload[0].payload
  return (
    <div className="rounded-lg bg-[#102A43] text-white px-3 py-2 shadow-lg text-xs border border-white/10">
      <p className="font-semibold">{item.name}</p>
      <p className="text-slate-200 mt-0.5">
        {item.count.toLocaleString()} routes ({item.percentage}%)
      </p>
    </div>
  )
}

export default function RiskDistributionChart({ data }) {
  return (
    <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-col h-full">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-bold text-[#102A43]">Risk Distribution</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Corridor risk breakdown across analyzed trips
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-md bg-slate-100 text-[11px] font-semibold text-[#102A43]">
          Last 30 Days
        </span>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
            <XAxis
              dataKey="name"
              tick={{ fill: '#475569', fontSize: 11, fontWeight: 500 }}
              axisLine={{ stroke: '#E2E8F0' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#64748B', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F8FAFC' }} />
            <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={46}>
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Breakdown legend */}
      <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {data.map((item) => (
          <div key={item.name} className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: item.fill }}
            />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#172B4D] truncate">{item.level}</p>
              <p className="text-[10px] text-slate-500 tabular-nums">{item.percentage}%</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
