import { BarChart3, PanelLeft } from 'lucide-react'
import { Link } from 'react-router'
import NavSearch from './NavSearch.jsx'
import NotificationMenu from './NotificationMenu.jsx'
import ProfileMenu from './ProfileMenu.jsx'

export default function Navbar({ showSidebarToggle = false, sidebarCollapsed = false, onToggleSidebar }) {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
      <nav className="px-4 h-16 grid grid-cols-[1fr_minmax(0,28rem)_1fr] items-center gap-4">
        {/* Left: sidebar toggle (project pages only) + logo */}
        <div className="flex items-center gap-2 justify-self-start">
          {/* Always takes its space so the logo never moves; just hidden outside projects. */}
          <button
            type="button"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={showSidebarToggle ? !sidebarCollapsed : undefined}
            aria-hidden={!showSidebarToggle}
            tabIndex={showSidebarToggle ? 0 : -1}
            onClick={onToggleSidebar}
            className={`rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 ${showSidebarToggle ? '' : 'invisible'}`}
          >
            <PanelLeft className="size-5" />
          </button>
          <Link to="/" className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-md bg-indigo-600 text-white">
              <BarChart3 className="size-4" />
            </span>
            <span className="hidden sm:block whitespace-nowrap text-lg font-semibold tracking-tight">
              Procure Analytics
            </span>
          </Link>
        </div>

        {/* Center: search */}
        <NavSearch />

        {/* Right: alerts + profile */}
        <div className="flex items-center gap-2 justify-self-end">
          <NotificationMenu />
          <ProfileMenu />
        </div>
      </nav>
    </header>
  )
}
