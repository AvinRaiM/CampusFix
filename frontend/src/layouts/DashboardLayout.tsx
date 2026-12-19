import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from '@/components/Navbar'
import Sidebar from '@/components/Sidebar'

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="cf-ambient-bg min-h-screen bg-white text-[#0f172a]">
      <Navbar variant="dashboard" onMenuClick={() => setSidebarOpen(true)} />

      <div className="flex w-full">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main
          className="min-w-0 flex-1 bg-[#F4F6FA] px-4 py-6 text-[#34445B] md:px-6 lg:px-8 lg:py-8"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 60% 35% at 8% 0%, rgba(40, 100, 239, 0.055), transparent 60%), radial-gradient(ellipse 50% 35% at 95% 12%, rgba(8, 126, 155, 0.055), transparent 60%), radial-gradient(ellipse 55% 40% at 88% 95%, rgba(105, 65, 198, 0.045), transparent 60%)',
          }}
        >
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
