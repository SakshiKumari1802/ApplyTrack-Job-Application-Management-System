import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { getAllowedOrigins } from './config/origins.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import { restrictUntrustedOrigin } from './middleware/restrictUntrustedOrigin.js'
import { authenticate } from './middleware/authenticate.js'
import applicationsRouter from './routes/applications.routes.js'
import authRouter from './routes/auth.routes.js'
import dashboardRouter from './routes/dashboard.routes.js'
import healthRouter from './routes/health.routes.js'

const createApp = () => {
  const app = express()
  const allowedOrigins = getAllowedOrigins()

  app.use(helmet())
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true)
        }

        return callback(null, false)
      },
      credentials: true,
    }),
  )
  app.use(restrictUntrustedOrigin(allowedOrigins))
  app.use(express.json({ limit: '10kb' }))
  app.use(cookieParser())

  app.use('/api/health', healthRouter)
  app.use('/api/auth', authRouter)
  app.use('/api/applications', authenticate, applicationsRouter)
  app.use('/api/dashboard', authenticate, dashboardRouter)
  app.use(notFound)
  app.use(errorHandler)

  return app
}

export default createApp
