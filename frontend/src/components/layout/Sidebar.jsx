import { BriefcaseBusiness, LayoutDashboard, LogOut, Sparkles } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/applications', label: 'Applications', Icon: BriefcaseBusiness },
]

export const Sidebar = ({ isOpen, onNavigate, onLogout, user }) => (
  <aside className={`sidebar${isOpen ? ' sidebar--open' : ''}`}>
    <div className="brand-lockup">
      <div className="brand-lockup__mark">
        <Sparkles size={20} aria-hidden="true" />
      </div>
      <div>
        <span className="brand-lockup__name">ApplyTrack</span>
        <span className="brand-lockup__caption">CAREER WORKSPACE</span>
      </div>
    </div>

    <span className="sidebar__section-label">WORKSPACE</span>
    <nav className="sidebar__nav" aria-label="Main navigation">
      {navigation.map(({ to, label, Icon }) => (
        <NavLink
          className={({ isActive }) =>
            `sidebar__link${isActive ? ' sidebar__link--active' : ''}`
          }
          key={to}
          onClick={onNavigate}
          to={to}
        >
          <Icon size={19} aria-hidden="true" />
          <span>{label}</span>
          {to === '/applications' && (
            <span className="sidebar__link-arrow" aria-hidden="true">
              →
            </span>
          )}
        </NavLink>
      ))}
    </nav>

    <div className="sidebar__bottom">
      <div className="sidebar-tip">
        <div className="sidebar-tip__icon">
          <Sparkles size={16} aria-hidden="true" />
        </div>
        <strong>Stay in the loop</strong>
        <p>Keep every follow-up and next step in one calm place.</p>
      </div>
      <div className="sidebar__account">
        <div className="avatar avatar--sidebar" aria-hidden="true">
          {user?.name?.slice(0, 1).toUpperCase()}
        </div>
        <div className="sidebar__account-name">
          <strong>{user?.name}</strong>
          <span>{user?.email}</span>
        </div>
        <button
          type="button"
          className="sidebar__logout"
          aria-label="Sign out"
          title="Sign out"
          onClick={onLogout}
        >
          <LogOut size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  </aside>
)
