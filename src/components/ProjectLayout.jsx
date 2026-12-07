import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import Navbar from './Navbar.jsx'
import Sidebar from './Sidebar.jsx'

const KEY = 'sidebar-collapsed'

// Frame for a project page: navbar on top, that project's collapsible sidebar on the left.
export default function ProjectLayout({ title, items, children }) {
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(KEY) === 'true')

  useEffect(() => {
    localStorage.setItem(KEY, String(collapsed))
  }, [collapsed])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar showSidebarToggle sidebarCollapsed={collapsed} onToggleSidebar={() => setCollapsed((c) => !c)} />
      <div className="flex">
        <Sidebar title={title} items={items} collapsed={collapsed} />
        {/* Keyed by path so each page fades in when you navigate to it */}
        <main key={pathname} className="animate-fade-in min-w-0 flex-1 px-6 py-8 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  )
}
