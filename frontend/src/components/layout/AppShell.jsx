import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { useToast } from '../../hooks/useToast.js'
import { getApiErrorMessage } from '../../utils/apiError.js'
import { Sidebar } from './Sidebar.jsx'

const pageTitles = {
  '/dashboard': 'Overview',
  '/applications': 'Applications',
}

export const AppShell = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuth()
  const { notify } = useToast()
  const location = useLocation()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await logout()
      notify('You have been signed out.')
      navigate('/login', { replace: true })
    } catch (error) {
      notify(getApiErrorMessage(error, 'Could not sign out. Try again.'), 'error')
    }
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <Sidebar
        isOpen={sidebarOpen}
        onNavigate={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        user={user}
      />
      <div className="app-shell__main">
        <header className="topbar">
          <button
            type="button"
            className="icon-button mobile-menu-button"
            aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="topbar__page">
            <span className="topbar__eyebrow">APPLYTRACK WORKSPACE</span>
            <h1>{pageTitles[location.pathname] ?? 'ApplyTrack'}</h1>
          </div>
          <div className="topbar__profile">
            <div className="avatar" aria-hidden="true">
              {user?.name?.slice(0, 1).toUpperCase()}
            </div>
            <div className="topbar__user">
              <span>{user?.name}</span>
              <small>Job seeker</small>
            </div>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
