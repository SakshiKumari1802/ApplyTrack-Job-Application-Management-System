import { Router } from 'express'
import mongoose from 'mongoose'

const router = Router()

const connectionStates = ['disconnected', 'connected', 'connecting', 'disconnecting']

router.get('/', (request, response) => {
  const databaseState = connectionStates[mongoose.connection.readyState] ?? 'unknown'
  const isDatabaseConnected = mongoose.connection.readyState === 1

  return response.status(isDatabaseConnected ? 200 : 503).json({
    status: isDatabaseConnected ? 'ok' : 'unavailable',
    database: databaseState,
  })
})

export default router
