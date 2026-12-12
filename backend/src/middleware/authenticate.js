import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import {
  AUTH_COOKIE_NAME,
  verifyAccessToken,
} from '../config/auth.js'
import { AppError } from '../utils/AppError.js'

export const authenticate = (request, response, next) => {
  const token = request.cookies?.[AUTH_COOKIE_NAME]

  if (!token) {
    return next(new AppError(401, 'Authentication required.'))
  }

  let payload

  try {
    payload = verifyAccessToken(token)
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return next(new AppError(401, 'Authentication required.'))
    }

    return next(error)
  }

  if (
    typeof payload === 'string' ||
    typeof payload.sub !== 'string' ||
    !mongoose.isValidObjectId(payload.sub)
  ) {
    return next(new AppError(401, 'Authentication required.'))
  }

  request.auth = { userId: payload.sub }
  return next()
}
