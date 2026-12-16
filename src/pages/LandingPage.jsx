import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  CloudRainWind,
  CloudSun,
  Compass,
  FileCheck2,
  Navigation,
  PlayCircle,
  Route,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import LandingNavbar from '../components/landing/LandingNavbar'
import LandingFooter from '../components/landing/LandingFooter'
import heroTruckImg from '../assets/hero-truck.jpg'
import corridorTruckImg from '../assets/corridor-truck.jpg'

const TRUST_VALUES = [
  {
    icon: Route,
    title: 'SMART ROUTING',
    description: 'Compare three alternative routes.',
  },
  {
    icon: CloudRainWind,
    title: 'WEATHER INTELLIGENCE',
    description: 'Understand weather before departure.',
  },
  {
    icon: ShieldCheck,
    title: 'TRUCK SAFETY',
    description: 'Identify dangerous weather conditions.',
  },
  {
    icon: Sparkles,
    title: 'SMART RECOMMENDATIONS',
    description: 'Find the safest available journey.',
  },
]

const FEATURES = [
  {
    icon: Route,
    title: 'Smart Route Planning',
    description:
      'Compare three different travel routes based on distance, journey time, and weather conditions.',
  },
  {
    icon: CloudSun,
    title: 'Weather Monitoring',
    description:
      'Monitor wind, rainfall, and snowfall along your entire journey.',
  },
  {
    icon: ShieldAlert,
    title: 'Weather Risk Detection',
    description:
      'Identify low, moderate, high, and severe weather conditions at important checkpoints.',
  },
  {
    icon: Navigation,
    title: 'Intelligent Route Recommendation',
    description:
      'Discover the most suitable available route by balancing weather safety and travel time.',
  },
]

const STEPS = [
  {
    step: 'STEP 1',
    title: 'PLAN YOUR JOURNEY',
    description:
      'Enter your starting location, destination, departure time, and truck load weight.',
    icon: Compass,
  },
  {
    step: 'STEP 2',
    title: 'ANALYZE WEATHER CONDITIONS',
    description:
      'Spotter checks weather conditions along three alternative routes using estimated checkpoint arrival times.',
    icon: CloudSun,
  },
  {
    step: 'STEP 3',
    title: 'CHOOSE A SAFER ROUTE',
    description:
      'Compare the route risks and select the safest available travel option.',
    icon: ShieldCheck,
  },
]

export default function LandingPage() {
  const navigate = useNavigate()

  const scrollToFeatures = () => {
    const el = document.getElementById('features')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div id="home" className="min-h-screen bg-[#060B16] text-white flex flex-col">
      <LandingNavbar />

      <main className="flex-1">
        {/* 1. FULL-BLEED CINEMATIC DARK HERO SECTION */}
        <section className="relative min-h-[88vh] lg:min-h-screen flex flex-col justify-between pt-24 pb-8 overflow-hidden bg-[#060B16]">
          {/* Full-bleed Semi-Truck Photography Backdrop (mirrored so cab anchors right side) */}
          <motion.div
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
            className="absolute inset-0 z-0"
          >
            <img
              src={heroTruckImg}
              alt="Modern Class 8 heavy-duty semi-truck on a highway corridor at dusk"
              className="h-full w-full object-cover object-center lg:object-[35%_center] scale-x-[-1] brightness-[0.62] contrast-[1.16] saturate-[0.82]"
            />
            {/* Cool midnight-navy atmospheric tint */}
            <div className="absolute inset-0 bg-[#091B36]/45 mix-blend-multiply" />
            {/* Strong left-to-right gradient fade for clean left text legibility */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, #060B16 0%, rgba(6,11,22,0.92) 34%, rgba(6,11,22,0.52) 60%, rgba(6,11,22,0.22) 100%)',
              }}
            />
            {/* Bottom vignette fade into glass strip */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(6,11,22,0.55) 0%, rgba(6,11,22,0) 28%, rgba(6,11,22,0.75) 84%, #060B16 100%)',
              }}
            />
          </motion.div>

          {/* Main Hero Left Content */}
          <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 flex-1 flex items-center py-10 lg:py-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="max-w-xl space-y-6"
            >
              <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] text-[#3B82F6]">
                WEATHER-AWARE TRUCK ROUTING
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.06] text-white">
                Every Mile Safer.
                <br />
                Every Journey
                <br />
                <span className="text-[#3B82F6]">Smarter.</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">
                Plan your journey with confidence. Spotter helps truck drivers identify safer
                routes by understanding weather conditions, road risks, and travel time before
                hitting the road.
              </p>

              <p className="text-xs font-medium text-slate-400 border-l-2 border-[#3B82F6] pl-3">
                &ldquo;Safe journeys start with smart decisions.&rdquo;
              </p>

              {/* Hero CTAs matching reference button layout */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-bold tracking-wider uppercase px-6 py-3.5 shadow-lg shadow-blue-600/30 hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  <FileCheck2 className="h-4 w-4" />
                  Start Your Journey
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={scrollToFeatures}
                  className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-slate-100 text-xs sm:text-sm font-semibold tracking-wider uppercase px-5 py-3.5 backdrop-blur-xs transition-all cursor-pointer"
                >
                  <PlayCircle className="h-4 w-4 text-[#3B82F6]" />
                  Explore Features
                </button>
              </div>
            </motion.div>
          </div>

          {/* 2. GLASSMORPHIC TRUST & VALUE BAR ANCHORED AT BOTTOM OF HERO */}
          <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 mt-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18 }}
              className="rounded-xl bg-[#0B1526]/78 backdrop-blur-md border border-white/10 px-6 py-5 shadow-2xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:divide-x lg:divide-white/10">
                {TRUST_VALUES.map((item, idx) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.title}
                      className={`flex items-start gap-3.5 ${idx > 0 ? 'lg:pl-6' : ''}`}
                    >
                      <div className="h-10 w-10 rounded-full bg-[#1E3A8A]/35 border border-[#3B82F6]/45 text-[#60A5FA] flex items-center justify-center shrink-0">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[11px] font-bold tracking-wider uppercase text-white">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-300 mt-1 leading-snug">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </motion.div>
          </div>
        </section>

        {/* 3. FEATURES SECTION */}
        <section
          id="features"
          className="py-20 bg-[#0A1222] border-t border-white/8 scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#2563EB]/15 border border-[#3B82F6]/30 text-[#60A5FA] text-[11px] font-bold uppercase tracking-widest">
                Core Capabilities
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Everything You Need for a Safer Journey
              </h2>
              <p className="text-sm sm:text-base text-slate-400">
                Intelligent tools designed to make every truck journey more predictable and safer.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {FEATURES.map((feature, idx) => {
                const Icon = feature.icon
                return (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: idx * 0.08 }}
                    whileHover={{ y: -4 }}
                    className="rounded-2xl bg-[#0F1B30]/90 border border-white/10 hover:border-[#3B82F6]/50 p-6 shadow-lg transition-all flex flex-col"
                  >
                    <div className="h-12 w-12 rounded-xl bg-[#1E3A8A]/35 border border-[#3B82F6]/35 text-[#60A5FA] flex items-center justify-center">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-white">{feature.title}</h3>
                    <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
                      {feature.description}
                    </p>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 4. HOW IT WORKS SECTION */}
        <section
          id="how-it-works"
          className="py-20 bg-[#060B16] border-t border-white/8 scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/8 border border-white/15 text-slate-300 text-[11px] font-bold uppercase tracking-widest">
                Simple Workflow
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Your Journey in 3 Simple Steps
              </h2>
            </div>

            <div className="mt-14 relative">
              <div
                aria-hidden="true"
                className="hidden lg:block absolute top-11 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-[#2563EB]/20 via-[#3B82F6] to-[#14B8A6]/30"
              />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative">
                {STEPS.map((item, idx) => {
                  const Icon = item.icon
                  return (
                    <motion.div
                      key={item.step}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.35, delay: idx * 0.1 }}
                      className="rounded-2xl bg-[#0D1729] border border-white/10 p-7 text-center flex flex-col items-center relative"
                    >
                      <div className="h-16 w-16 rounded-2xl bg-[#102A43] text-[#60A5FA] border-2 border-[#3B82F6]/50 shadow-lg shadow-blue-950/50 flex items-center justify-center relative z-10">
                        <Icon className="h-7 w-7" />
                      </div>
                      <span className="mt-5 text-[11px] font-extrabold tracking-[0.18em] text-[#3B82F6]">
                        {item.step}
                      </span>
                      <h3 className="mt-1.5 text-lg font-bold text-white">{item.title}</h3>
                      <p className="mt-2.5 text-sm text-slate-400 leading-relaxed max-w-xs">
                        {item.description}
                      </p>
                    </motion.div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 5. BEAUTIFUL VISUAL SECTION */}
        <section
          id="about-spotter"
          className="py-20 bg-[#0A1222] border-t border-white/8 scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <motion.div
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6"
              >
                <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-white/15 aspect-[16/10]">
                  <img
                    src={corridorTruckImg}
                    alt="Commercial semi-truck driving along a highway corridor under clearing weather clouds"
                    className="h-full w-full object-cover brightness-[0.86] contrast-[1.08]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-tr from-[#060B16]/70 via-transparent to-transparent pointer-events-none" />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6 space-y-6"
              >
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2563EB]/18 border border-[#3B82F6]/35 text-[#60A5FA] text-[11px] font-bold uppercase tracking-widest">
                  Built for Real Highway Conditions
                </span>

                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white">
                  Don&apos;t Just Find a Route.
                  <br />
                  Understand the Journey.
                </h2>

                <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                  Weather can change the conditions of a long-distance journey. Spotter helps you
                  identify potential weather risks before they become road hazards.
                </p>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('/plan-route')}
                    className="inline-flex items-center gap-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs sm:text-sm tracking-wider uppercase px-7 py-3.5 shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
                  >
                    Plan Your First Journey
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 6. FINAL CALL-TO-ACTION SECTION */}
        <section className="py-20 bg-[#060B16] border-t border-white/8">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4 }}
              className="rounded-3xl bg-gradient-to-br from-[#0F1E36] to-[#091222] border border-white/12 shadow-2xl p-10 sm:p-14 space-y-5"
            >
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Your Next Journey Starts Here.
              </h2>
              <p className="text-base sm:text-lg text-slate-300 max-w-xl mx-auto">
                Travel smarter. Stay informed. Make safer route decisions.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="inline-flex items-center gap-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm tracking-wider uppercase px-8 py-4 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
                >
                  Get Started with Spotter
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  )
}
