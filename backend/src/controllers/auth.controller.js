import {
  AUTH_COOKIE_NAME,
  createAccessToken,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from '../config/auth.js'
import {
  authenticateUser,
  getUserById,
  registerUser,
} from '../services/auth.service.js'
import { AppError } from '../utils/AppError.js'

const toPublicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
})

const setAuthenticationCookie = (response, user) => {
  response.cookie(
    AUTH_COOKIE_NAME,
    createAccessToken(user._id),
    getAuthCookieOptions(),
  )
}

export const register = async (request, response) => {
  const user = await registerUser(request.body)
  setAuthenticationCookie(response, user)

  return response.status(201).json({ user: toPublicUser(user) })
}

export const login = async (request, response) => {
  const user = await authenticateUser(request.body)
  setAuthenticationCookie(response, user)

  return response.status(200).json({ user: toPublicUser(user) })
}

export const logout = (request, response) => {
  response.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions())
  return response.status(200).json({ message: 'Logged out successfully.' })
}

export const currentUser = async (request, response) => {
  const user = await getUserById(request.auth.userId)

  if (!user) {
    throw new AppError(401, 'Authentication required.')
  }

  return response.status(200).json({ user: toPublicUser(user) })
}
