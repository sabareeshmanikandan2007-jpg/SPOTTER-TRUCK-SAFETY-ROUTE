import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import Sidebar from './Sidebar'
import Header from './Header'
import { useSpotter } from '../../hooks/useSpotter'

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { toastMessage } = useSpotter()

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#172B4D]">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={`flex flex-col min-h-screen transition-all duration-200 ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[256px]'
        }`}
      >
        <Header onOpenMobileSidebar={() => setMobileOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Subtle status toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-[#102A43] text-white px-4 py-3 text-xs font-medium shadow-lg border border-white/10">
          <CheckCircle2 className="h-4 w-4 text-[#14B8A6] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}
