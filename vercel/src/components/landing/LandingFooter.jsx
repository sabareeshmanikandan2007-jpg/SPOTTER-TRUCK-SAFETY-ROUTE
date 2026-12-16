import { useNavigate } from 'react-router-dom'
import { Mail, ShieldCheck } from 'lucide-react'

const CURRENT_YEAR = new Date().getFullYear()

export default function LandingFooter() {
  const navigate = useNavigate()

  const scrollTo = (id) => {
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <footer id="contact" className="bg-[#050912] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-white/10 border border-[#3B82F6]/40 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-[#3B82F6]" />
              </div>
              <div>
                <div className="text-lg font-extrabold tracking-widest">SPOTTER</div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#60A5FA]">
                  Weather-Aware Truck Routing
                </div>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Commercial route intelligence built for truck drivers and fleet dispatchers to evaluate corridor weather risks before departure.
            </p>
            <p className="text-xs font-medium italic text-[#60A5FA]">
              &ldquo;Every mile matters. Every journey deserves safety.&rdquo;
            </p>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Navigation
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo('home')}
                  className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo('features')}
                  className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                >
                  Features
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo('how-it-works')}
                  className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="hover:text-[#60A5FA] transition-colors cursor-pointer"
                >
                  Operations Dashboard
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Contact & Dispatch Support
            </h4>
            <p className="text-sm text-slate-400">
              Questions about enterprise fleet deployment or route weather integration?
            </p>
            <a
              href="mailto:dispatch@spotterrouting.com"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#60A5FA] hover:text-white transition-colors"
            >
              <Mail className="h-4 w-4" />
              dispatch@spotterrouting.com
            </a>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/plan-route')}
                className="inline-flex items-center gap-2 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                Open Route Planner →
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {CURRENT_YEAR} SPOTTER – Weather-Aware Truck Routing. All rights reserved.</p>
          <p>Engineered for Safer Commercial Freight Corridors</p>
        </div>
      </div>
    </footer>
  )
}
