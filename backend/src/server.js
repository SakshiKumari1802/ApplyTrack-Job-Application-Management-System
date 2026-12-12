import 'dotenv/config'
import mongoose from 'mongoose'
import createApp from './app.js'
import { validateAuthConfiguration } from './config/auth.js'
import { connectToDatabase } from './config/db.js'

const port = Number(process.env.PORT || 5000)

const startServer = async () => {
  try {
    validateAuthConfiguration()
    await connectToDatabase()

    const app = createApp()
    const server = app.listen(port, () => {
      console.info(`ApplyTrack API listening on port ${port}.`)
    })

    const shutdown = (signal) => {
      console.info(`Received ${signal}; shutting down.`)
      server.close(() => {
        mongoose
          .disconnect()
          .catch((error) => {
            console.error(`MongoDB shutdown error (${error.name}).`)
            process.exitCode = 1
          })
      })
    }

    process.once('SIGINT', () => shutdown('SIGINT'))
    process.once('SIGTERM', () => shutdown('SIGTERM'))
  } catch (error) {
    console.error(
      `Server startup failed (${error.name}). Verify JWT_SECRET, MONGODB_URI and Atlas access.`,
    )
    process.exitCode = 1
  }
}

startServer()
