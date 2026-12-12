import { AppError } from '../utils/AppError.js'

const stateChangingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export const restrictUntrustedOrigin = (allowedOrigins) => (request, response, next) => {
  if (!stateChangingMethods.has(request.method)) {
    return next()
  }

  const origin = request.get('origin')

  if (origin && allowedOrigins.includes(origin)) {
    return next()
  }

  if (!origin && process.env.NODE_ENV !== 'production') {
    return next()
  }

  return next(new AppError(403, 'Request origin is not allowed.'))
}
