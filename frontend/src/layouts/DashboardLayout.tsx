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

        <main className="min-w-0 flex-1 bg-[#F8FAFF] px-4 py-6 text-[#475569] md:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
