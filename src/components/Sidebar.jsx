import { NavLink } from 'react-router'

function Tooltip({ text }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 z-20 ml-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
    >
      {/* small arrow pointing at the item */}
      <span className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-slate-900" />
      {text}
    </span>
  )
}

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
          const tooltip = collapsed ? <Tooltip text={label} /> : null

          if (to) {
            return (
              <NavLink
                key={label}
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
                {tooltip}
              </NavLink>
            )
          }

          return (
            <span key={label} tabIndex={0} aria-disabled="true" className={`${base} cursor-default text-slate-400 focus:outline-none`}>
              <Icon className="size-4.5 shrink-0" />
              {text}
              {!collapsed && <span className="ml-auto shrink-0 text-[11px] text-slate-400">Soon</span>}
              {tooltip}
            </span>
          )
        })}
      </nav>
    </aside>
  )
}
