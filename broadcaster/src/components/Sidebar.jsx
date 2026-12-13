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
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">
          <span />
        </span>
        {!collapsed && <span>streamly</span>}
      </div>
      <nav aria-label="Primary navigation">
        {links.map(([label, to, icon]) => (
          <NavLink
            key={label}
            to={to}
            end={to === '/'}
            className="nav-item"
            title={collapsed ? label : undefined}
          >
            <Icon name={icon} />
            {!collapsed && <span>{label}</span>}
            {label === 'Live running' && !collapsed && active && <i />}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <NavLink className="help-card" to="/settings">
          <span className="help-icon">?</span>
          {!collapsed && (
            <span>
              <b>Need help?</b>
              <small>Visit help center</small>
            </span>
          )}
        </NavLink>
        <NavLink className="account" to="/profile">
          <span className="avatar">JD</span>
          {!collapsed && (
            <span>
              <b>Jordan Davis</b>
              <small>Creator plan</small>
            </span>
          )}
          {!collapsed && <Icon name="dots" size={18} />}
        </NavLink>
      </div>
    </aside>
  );
}
