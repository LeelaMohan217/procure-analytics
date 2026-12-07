import { NavLink } from 'react-router'
import Tooltip from './Tooltip.jsx'

// Project sidebar. `items` are { label, icon, to? }; items without `to` show as "Soon".
export default function Sidebar({ title, items, collapsed }) {
  return (
    <aside
      className={`sticky top-16 h-[calc(100vh-4rem)] shrink-0 border-r border-slate-200 bg-white transition-[width] duration-200 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <nav aria-label={title} className="flex flex-col gap-1 p-3">
        <p className={`truncate px-2 pb-2 pt-1 text-xs font-medium text-slate-400 ${collapsed ? 'sr-only' : ''}`}>
          {title}
        </p>

        {items.map(({ label, icon: Icon, to }) => {
          const base = `group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors duration-150 ${collapsed ? 'justify-center' : ''}`
          const text = <span className={collapsed ? 'sr-only' : 'truncate'}>{label}</span>
          // Labels are hidden when collapsed, so only then does the tooltip name the item.
          const tip = collapsed ? label : null

          if (to) {
            return (
              <Tooltip key={label} content={tip} side="right" className="block">
                <NavLink
                  to={to}
                  end
                  className={({ isActive }) =>
                    `${base} ${
                      isActive
                        ? 'bg-indigo-50 font-medium text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="size-4.5 shrink-0" />
                  {text}
                </NavLink>
              </Tooltip>
            )
          }

          return (
            <Tooltip key={label} content={tip && `${label} (soon)`} side="right" className="block">
              <span
                tabIndex={0}
                aria-disabled="true"
                className={`${base} cursor-default text-slate-400 focus:outline-none`}
              >
                <Icon className="size-4.5 shrink-0" />
                {text}
                {!collapsed && <span className="ml-auto shrink-0 text-[11px] text-slate-400">Soon</span>}
              </span>
            </Tooltip>
          )
        })}
      </nav>
    </aside>
  )
}
