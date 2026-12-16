import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Compass, FileCheck2, Menu, ShieldCheck, X } from 'lucide-react'

const NAV_LINKS = [
  { label: 'HOME', targetId: 'home' },
  { label: 'FEATURES', targetId: 'features' },
  { label: 'HOW IT WORKS', targetId: 'how-it-works' },
  { label: 'ABOUT SPOTTER', targetId: 'about-spotter' },
  { label: 'CONTACT', targetId: 'contact' },
]

export default function LandingNavbar() {
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [activeId, setActiveId] = useState('home')
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollToSection = (id) => {
    setActiveId(id)
    setMobileOpen(false)
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#060B16]/92 backdrop-blur-md border-b border-white/10 shadow-lg shadow-black/25'
          : 'bg-gradient-to-b from-[#060B16]/85 via-[#060B16]/45 to-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Left: Spotter Logo */}
        <button
          type="button"
          onClick={() => scrollToSection('home')}
          className="flex items-center gap-3 text-left focus:outline-none cursor-pointer group"
        >
          <div className="h-10 w-10 rounded-full bg-white/10 border border-white/25 flex items-center justify-center group-hover:border-[#3B82F6] transition-colors">
            <ShieldCheck className="h-5 w-5 text-[#3B82F6]" />
          </div>
          <div className="leading-tight">
            <div className="text-base font-extrabold tracking-widest text-white">SPOTTER</div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-300">
              WEATHER-AWARE ROUTING
            </div>
          </div>
        </button>

        {/* Center: Uppercase Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.targetId
            return (
              <button
                key={link.targetId}
                type="button"
                onClick={() => scrollToSection(link.targetId)}
                className={`relative py-2 text-[11px] font-semibold tracking-[0.14em] transition-colors cursor-pointer ${
                  isActive ? 'text-[#60A5FA]' : 'text-slate-200 hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute left-0 right-0 bottom-0 h-0.5 rounded-full bg-[#3B82F6]" />
                )}
              </button>
            )
          })}
        </nav>

        {/* Right: Secondary Pill + Electric Blue CTA */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/plan-route')}
            className="hidden xl:inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white transition-all cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-[#3B82F6]" />
            Plan Route
          </button>

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold tracking-wider uppercase px-5 py-2.5 shadow-md shadow-blue-600/30 transition-all cursor-pointer"
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            Get Started
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="lg:hidden h-10 w-10 rounded-lg border border-white/15 bg-white/5 flex items-center justify-center text-white cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#080F1E]/98 backdrop-blur-md px-4 py-4 space-y-1.5 shadow-2xl">
          {NAV_LINKS.map((link) => (
            <button
              key={link.targetId}
              type="button"
              onClick={() => scrollToSection(link.targetId)}
              className="block w-full text-left rounded-lg px-3 py-2.5 text-xs font-bold tracking-wider text-slate-200 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              {link.label}
            </button>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                navigate('/dashboard')
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] text-white text-xs font-bold tracking-wider uppercase px-5 py-3 cursor-pointer"
            >
              Get Started →
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
