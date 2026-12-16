import { getRiskMeta } from '../../utils/riskUtils'

export default function RiskBadge({ level, size = 'sm', showDot = true }) {
  const meta = getRiskMeta(level)
  const sizeClass =
    size === 'md'
      ? 'px-3 py-1 text-xs font-semibold gap-1.5'
      : 'px-2.5 py-0.5 text-[11px] font-semibold gap-1.5'

  return (
    <span
      className={`inline-flex items-center rounded-full border ${meta.bgClass} ${meta.textClass} ${meta.borderClass} ${sizeClass} whitespace-nowrap`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />}
      {meta.label}
    </span>
  )
}
