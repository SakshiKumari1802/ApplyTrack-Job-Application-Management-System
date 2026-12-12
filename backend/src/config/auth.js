import jwt from 'jsonwebtoken'
import { getAllowedOrigins } from './origins.js'

export const AUTH_COOKIE_NAME = 'applytrack_token'

const TOKEN_ISSUER = 'applytrack-api'
const TOKEN_AUDIENCE = 'applytrack-client'
const TOKEN_LIFETIME = '7d'
const COOKIE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET

  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 bytes.')
  }

  return secret
}

export const validateAuthConfiguration = () => {
  getJwtSecret()

  if (process.env.NODE_ENV === 'production' && getAllowedOrigins().length === 0) {
    throw new Error('CLIENT_ORIGINS must be configured in production.')
  }
}

export const createAccessToken = (userId) =>
  jwt.sign({ sub: userId.toString() }, getJwtSecret(), {
    algorithm: 'HS256',
    audience: TOKEN_AUDIENCE,
    expiresIn: TOKEN_LIFETIME,
    issuer: TOKEN_ISSUER,
  })

export const verifyAccessToken = (token) =>
  jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
    audience: TOKEN_AUDIENCE,
    issuer: TOKEN_ISSUER,
  })

export const getAuthCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production'

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: COOKIE_LIFETIME_MS,
  }
}

export const getClearAuthCookieOptions = () => {
  const { maxAge, ...options } = getAuthCookieOptions()
  return options
}
