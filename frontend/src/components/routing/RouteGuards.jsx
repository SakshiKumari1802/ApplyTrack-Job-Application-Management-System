import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { LoadingState } from '../ui/LoadingState.jsx'

export const ProtectedRoute = () => {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <LoadingState fullPage label="Checking your session…" />
  }

  return user ? (
    <Outlet />
  ) : (
    <Navigate to="/login" replace state={{ from: location }} />
  )
}

export const GuestRoute = () => {
  const { user, loading } = useAuth()

  if (loading) {
    return <LoadingState fullPage label="Checking your session…" />
  }

  return user ? <Navigate to="/dashboard" replace /> : <Outlet />
}
