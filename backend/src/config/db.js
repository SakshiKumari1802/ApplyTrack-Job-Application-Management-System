import mongoose from 'mongoose'

mongoose.connection.on('error', (error) => {
  console.error(`MongoDB connection error (${error.name}).`)
})

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected.')
})

export const connectToDatabase = async () => {
  const { MONGODB_URI } = process.env

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured.')
  }

  await mongoose.connect(MONGODB_URI)
  console.info('Connected to MongoDB.')
}
