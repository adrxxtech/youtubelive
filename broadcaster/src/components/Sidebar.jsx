import { NavLink } from 'react-router-dom';
import Icon from './Icon';
const links = [
  ['Dashboard', '/', 'grid'],
  ['Live running', '/live', 'live'],
  ['Create live', '/create-live', 'plus'],
  ['Settings', '/settings', 'settings'],
  ['Profile', '/profile', 'user'],
];
export default function Sidebar({ collapsed, active }) {
  const width = collapsed ? 'lg:w-19 lg:px-3' : 'lg:w-62 lg:px-4';
  return (
    <aside
      className={`${width} sticky top-0 z-30 flex h-16 shrink-0 items-center overflow-hidden bg-slate-950 px-4 text-slate-400 transition-all duration-200 lg:h-screen lg:flex-col lg:items-stretch lg:py-7`}
    >
      <div className="flex h-9 shrink-0 items-center gap-2.5 text-xl font-bold text-white lg:mb-10 lg:px-2.5">
        <span className="grid size-6 place-items-center rounded-lg bg-gradient-to-br from-violet-400 to-indigo-700">
          <span className="size-2.5 rounded-full border-2 border-white" />
        </span>
        {!collapsed && <span>streamly</span>}
      </div>
      <nav className="ml-auto flex gap-1 overflow-x-auto lg:ml-0 lg:grid lg:gap-1.5" aria-label="Primary navigation">
        {links.map(([label, to, icon]) => (
          <NavLink
            key={label}
            to={to}
            end={to === '/'}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `flex h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-sm transition hover:bg-slate-800 hover:text-white lg:h-11 ${isActive ? 'bg-violet-600 font-semibold text-white shadow-lg shadow-violet-950/30' : ''} ${collapsed ? 'lg:justify-center lg:px-0' : ''}`
            }
          >
            <Icon name={icon} />
            {!collapsed && (
              <>
                <span className="hidden lg:inline">{label}</span>
                {label === 'Live running' && active && (
                  <i className="ml-auto size-1.5 rounded-full bg-rose-400" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto hidden gap-3 lg:grid">
        <NavLink
          className={`flex min-h-16 items-center gap-2 rounded-xl bg-slate-800 p-2.5 text-slate-200 ${collapsed ? 'justify-center' : ''}`}
          to="/settings"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-slate-700 font-bold">
            ?
          </span>
          {!collapsed && (
            <span>
              <b className="block text-xs">Need help?</b>
              <small className="mt-0.5 block text-[11px] text-slate-400">Visit help center</small>
            </span>
          )}
        </NavLink>
        <NavLink
          className={`flex items-center gap-2 p-1 text-slate-100 ${collapsed ? 'justify-center' : ''}`}
          to="/profile"
        >
          <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-orange-300 to-rose-500 text-xs font-bold">
            JD
          </span>
          {!collapsed && (
            <>
              <span>
                <b className="block text-xs">Jordan Davis</b>
                <small className="mt-0.5 block text-[11px] text-slate-400">Creator plan</small>
              </span>
              <Icon name="dots" size={18} />
            </>
          )}
        </NavLink>
      </div>
    </aside>
  );
}
