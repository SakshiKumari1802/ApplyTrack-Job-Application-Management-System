import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import { AppError } from '../utils/AppError.js'

const BCRYPT_ROUNDS = 12

export const registerUser = async ({ name, email, password }) => {
  const existingUser = await User.exists({ email })

  if (existingUser) {
    throw new AppError(409, 'An account with that email already exists.')
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  try {
    return await User.create({ name, email, passwordHash })
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(409, 'An account with that email already exists.')
    }

    throw error
  }
}

export const authenticateUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+passwordHash')

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'Invalid email or password.')
  }

  return user
}

export const getUserById = (userId) =>
  User.findById(userId).select('name email createdAt updatedAt').lean()
