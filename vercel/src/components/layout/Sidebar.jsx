import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Route,
  GitCompareArrows,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react'
import { useSpotter } from '../../hooks/useSpotter'

const NAV_ITEMS = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, exact: true },
  { label: 'Plan a Route', to: '/plan-route', icon: Route, matchPaths: ['/plan-route', '/route-results'] },
  {
    label: 'Route & Weather',
    to: '/route-comparison',
    icon: GitCompareArrows,
    matchPaths: ['/route-comparison', '/weather-intelligence'],
  },
  { label: 'Trip History', to: '/trip-history', icon: History },
  { label: 'Settings', to: '/settings', icon: Settings },
]

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const { showToast } = useSpotter()

  const isItemActive = (item) => {
    if (item.exact) return location.pathname === item.to
    if (item.matchPaths) {
      return item.matchPaths.some((p) => location.pathname.startsWith(p))
    }
    return location.pathname.startsWith(item.to)
  }

  const handleLogout = () => {
    showToast('Session locked — Demo dispatcher profile remains active.')
  }

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-screen bg-[#102A43] text-white flex flex-col border-r border-[#1E3A5F] transition-all duration-200 ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-[256px]'
        } ${mobileOpen ? 'translate-x-0 w-[256px]' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => {
              navigate('/')
              onCloseMobile()
            }}
            className="flex items-center gap-3 text-left focus:outline-none cursor-pointer"
          >
            <div className="h-9 w-9 rounded-lg bg-[#14B8A6]/15 border border-[#14B8A6]/40 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5 text-[#14B8A6]" />
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <div className="text-base font-bold tracking-wider text-white">SPOTTER</div>
                <div className="text-[10px] font-medium uppercase tracking-widest text-teal-300/80">
                  Weather Routing
                </div>
              </div>
            )}
          </button>

          {/* Desktop collapse button */}
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden h-8 w-8 flex items-center justify-center rounded-md text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {!collapsed && (
            <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Dispatch Console
            </div>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = isItemActive(item)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                title={collapsed ? item.label : undefined}
                className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-[#14B8A6]/18 text-white border border-[#14B8A6]/35 shadow-xs'
                    : 'text-slate-300 hover:bg-[#163A5F] hover:text-white border border-transparent'
                } ${collapsed ? 'justify-center px-2' : ''}`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    active ? 'text-[#14B8A6]' : 'text-slate-400 group-hover:text-teal-300'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            )
          })}
        </nav>

        {/* Bottom User Profile & Account Actions */}
        <div className="p-3 border-t border-white/10 bg-[#0D2338] space-y-2 shrink-0">
          <div
            className={`flex items-center gap-3 rounded-lg p-2 bg-white/5 border border-white/10 ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <div className="h-9 w-9 rounded-full bg-[#14B8A6] text-[#102A43] font-bold text-xs flex items-center justify-center shrink-0">
              MV
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">Marcus Vance</p>
                <p className="text-[11px] text-slate-300 truncate">Fleet Ops • Enterprise</p>
              </div>
            )}
          </div>

          <div className={`flex ${collapsed ? 'flex-col gap-1' : 'items-center gap-1.5'}`}>
            <button
              type="button"
              onClick={() => {
                navigate('/settings')
                onCloseMobile()
              }}
              title="Account Information"
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer ${
                collapsed ? 'w-full' : ''
              }`}
            >
              <UserCheck className="h-3.5 w-3.5 text-[#14B8A6] shrink-0" />
              {!collapsed && <span>Account</span>}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-300 hover:text-red-200 hover:bg-red-500/15 transition-colors cursor-pointer ${
                collapsed ? 'w-full' : ''
              }`}
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
