import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import Sidebar from './Sidebar';
export default function AppLayout({ children, active }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar collapsed={collapsed} active={active} />
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur sm:px-8">
          <button
            className="rounded-xl p-2 text-slate-500 transition hover:bg-violet-50 hover:text-violet-700"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
          >
            <Icon name={collapsed ? 'expand' : 'collapse'} />
          </button>
          <div className="flex items-center gap-4">
            <button
              className="rounded-xl p-2 text-slate-500 transition hover:bg-violet-50 hover:text-violet-700"
              aria-label="Notifications"
            >
              <Icon name="bell" />
            </button>
            <Link
              className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-orange-300 to-rose-500 text-xs font-bold text-white ring-2 ring-rose-100"
              to="/profile"
            >
              JD
            </Link>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
