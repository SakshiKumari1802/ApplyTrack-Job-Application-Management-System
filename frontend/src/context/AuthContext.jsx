import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from '../services/authService.js'
import { getApiErrorMessage } from '../utils/apiError.js'
import { AuthContext } from './AuthContextValue.js'
import { useToast } from '../hooks/useToast.js'

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const { notify } = useToast()

  useEffect(() => {
    let active = true

    getCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser)
        }
      })
      .catch((error) => {
        if (active && error.response?.status !== 401) {
          notify(getApiErrorMessage(error, 'Could not restore your session.'), 'error')
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [notify])

  useEffect(() => {
    const handleExpiredSession = () => {
      setUser(null)
      setLoading(false)
      notify('Your session has expired. Please sign in again.', 'error')
    }

    window.addEventListener('applytrack:session-expired', handleExpiredSession)
    return () =>
      window.removeEventListener(
        'applytrack:session-expired',
        handleExpiredSession,
      )
  }, [notify])

  const login = useCallback(async (credentials) => {
    const authenticatedUser = await loginRequest(credentials)
    setUser(authenticatedUser)
    return authenticatedUser
  }, [])

  const register = useCallback(async (details) => {
    const authenticatedUser = await registerRequest(details)
    setUser(authenticatedUser)
    return authenticatedUser
  }, [])

  const logout = useCallback(async () => {
    await logoutRequest()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
