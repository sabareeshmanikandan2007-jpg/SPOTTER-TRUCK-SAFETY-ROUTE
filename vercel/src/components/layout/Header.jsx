import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Clock,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
  X,
} from 'lucide-react'
import { useClock } from '../../hooks/useClock'
import { useSpotter } from '../../hooks/useSpotter'
import { FREIGHT_LOCATIONS } from '../../data/mockLocations'
import RiskBadge from '../common/RiskBadge'

const ROUTE_META = {
  '/dashboard': { title: 'Operations Overview', crumbs: ['Spotter', 'Overview'] },
  '/plan-route': { title: 'Plan a Route', crumbs: ['Spotter', 'Plan a Route'] },
  '/route-results': {
    title: 'Route Analysis Results',
    crumbs: ['Spotter', 'Plan a Route', 'Analysis Results'],
  },
  '/route-comparison': {
    title: 'Route & Weather Intelligence',
    crumbs: ['Spotter', 'Route & Weather'],
  },
  '/weather-intelligence': {
    title: 'Route & Weather Intelligence',
    crumbs: ['Spotter', 'Route & Weather'],
  },
  '/trip-history': { title: 'Trip History', crumbs: ['Spotter', 'Trip History'] },
  '/settings': { title: 'Platform Settings', crumbs: ['Spotter', 'Settings'] },
}

export default function Header({ onOpenMobileSidebar }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { formattedDate, formattedTime } = useClock()
  const {
    notifications,
    markAllNotificationsRead,
    tripHistory,
    loadTripAsAnalysis,
    showToast,
  } = useSpotter()

  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const searchRef = useRef(null)
  const notifRef = useRef(null)
  const profileRef = useRef(null)

  const pageMeta = ROUTE_META[location.pathname] || ROUTE_META['/dashboard']
  const unreadCount = notifications.filter((n) => !n.read).length

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const matchedTrips = searchQuery.trim()
    ? tripHistory
        .filter(
          (t) =>
            t.origin.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.destination.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.id.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .slice(0, 4)
    : tripHistory.slice(0, 3)

  const matchedHubs = searchQuery.trim()
    ? FREIGHT_LOCATIONS.filter(
        (loc) =>
          loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          loc.hub.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 3)
    : []

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu + Title & Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden h-9 w-9 rounded-lg border border-slate-200 flex items-center justify-center text-[#172B4D] hover:bg-slate-50 cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            {pageMeta.crumbs.map((crumb, idx) => (
              <span key={crumb} className="flex items-center gap-1.5">
                {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-300" />}
                <span
                  className={
                    idx === pageMeta.crumbs.length - 1 ? 'text-[#14B8A6] font-semibold' : ''
                  }
                >
                  {crumb}
                </span>
              </span>
            ))}
          </div>
          <h1 className="text-base sm:text-lg font-bold text-[#102A43] truncate leading-tight">
            {pageMeta.title}
          </h1>
        </div>
      </div>

      {/* Right: Date/Time + Search + Notifications + Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Live Date & Time */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
          <Clock className="h-3.5 w-3.5 text-[#14B8A6]" />
          <span className="font-medium text-[#172B4D]">{formattedDate}</span>
          <span className="text-slate-300">|</span>
          <span className="font-semibold text-[#102A43] tabular-nums">{formattedTime}</span>
        </div>

        {/* Global Search */}
        <div className="relative" ref={searchRef}>
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            title="Global Search"
            className="h-9 w-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-[#102A43] hover:border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>

          {searchOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white border border-slate-200 shadow-xl p-3 z-50">
              <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus-within:bg-white focus-within:border-[#14B8A6]">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search trips, hubs, or trip IDs..."
                  className="w-full text-xs bg-transparent outline-none text-[#172B4D] placeholder:text-slate-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-1">
                  Recent & Matching Trips
                </p>
                {matchedTrips.length === 0 ? (
                  <p className="text-xs text-slate-400 px-2 py-2">No matching trips found.</p>
                ) : (
                  matchedTrips.map((trip) => (
                    <button
                      key={trip.id}
                      type="button"
                      onClick={async () => {
                        await loadTripAsAnalysis(trip)
                        setSearchOpen(false)
                        navigate('/route-results')
                      }}
                      className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#102A43] truncate">
                          {trip.origin} → {trip.destination}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {trip.id} • {trip.date}
                        </p>
                      </div>
                      <RiskBadge level={trip.weatherRisk} />
                    </button>
                  ))
                )}

                {matchedHubs.length > 0 && (
                  <>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-1 pt-1">
                      Freight Hubs
                    </p>
                    {matchedHubs.map((hub) => (
                      <button
                        key={hub.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false)
                          navigate('/plan-route', { state: { presetOrigin: hub.name } })
                        }}
                        className="w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-50 cursor-pointer"
                      >
                        <div>
                          <p className="text-xs font-medium text-[#172B4D]">{hub.name}</p>
                          <p className="text-[11px] text-slate-400">{hub.hub}</p>
                        </div>
                        <span className="text-[10px] font-medium text-[#14B8A6]">Plan</span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            title="Weather & Dispatch Notifications"
            className="relative h-9 w-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-[#102A43] hover:border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-[#102A43]">Weather & Fleet Alerts</h3>
                  <p className="text-[11px] text-slate-400">{unreadCount} unread advisories</p>
                </div>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-semibold text-[#14B8A6] hover:text-[#0D9488] cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setNotifOpen(false)
                      navigate('/weather-intelligence')
                    }}
                    className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                      !item.read ? 'bg-teal-50/35' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#102A43]">{item.title}</p>
                      <RiskBadge level={item.severity} />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">{item.detail}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{item.time}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white pl-1.5 pr-2.5 py-1 hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
          >
            <div className="h-7 w-7 rounded-full bg-[#102A43] text-white text-xs font-bold flex items-center justify-center">
              MV
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-semibold text-[#102A43]">Marcus Vance</p>
              <p className="text-[10px] text-slate-500">Lead Dispatcher</p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-50">
              <div className="px-3.5 py-2.5 border-b border-slate-100">
                <p className="text-xs font-bold text-[#102A43]">Marcus Vance</p>
                <p className="text-[11px] text-slate-500">m.vance@spotterfreight.io</p>
                <span className="mt-1.5 inline-flex items-center px-2 py-0.5 rounded bg-teal-50 text-[#0D9488] text-[10px] font-semibold">
                  Enterprise Fleet Tier
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false)
                  navigate('/settings')
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#172B4D] hover:bg-slate-50 cursor-pointer"
              >
                <User className="h-3.5 w-3.5 text-slate-400" />
                Account Information
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false)
                  navigate('/settings')
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#172B4D] hover:bg-slate-50 cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                Fleet Preferences
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false)
                  showToast('Signed out simulation — active dispatcher session retained.')
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
