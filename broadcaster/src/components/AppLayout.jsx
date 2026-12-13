import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import Sidebar from './Sidebar';
export default function AppLayout({ children, active }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className={'app-shell ' + (collapsed ? 'sidebar-collapsed' : '')}>
      <Sidebar collapsed={collapsed} active={active} />
      <main className="content">
        <header className="topbar">
          <button
            className="sidebar-toggle"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
          >
            <Icon name={collapsed ? 'expand' : 'collapse'} />
          </button>
          <div className="topbar-actions">
            <button className="icon-button" aria-label="Notifications">
              <Icon name="bell" />
            </button>
            <Link className="header-avatar" to="/profile">
              JD
            </Link>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
