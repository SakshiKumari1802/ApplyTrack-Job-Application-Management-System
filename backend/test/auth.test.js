import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import request from 'supertest'
import { after, before, beforeEach, test } from 'node:test'
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from '../src/config/auth.js'
import createApp from '../src/app.js'
import User from '../src/models/User.js'

const frontendOrigin = 'http://localhost:5173'
const validRegistration = {
  name: 'ApplyTrack User',
  email: 'person@example.com',
  password: 'a-strong-password',
}

let app
let simulateUniqueIndexCollision = false
const users = []

const originalEnvironment = {
  CLIENT_ORIGINS: process.env.CLIENT_ORIGINS,
  JWT_SECRET: process.env.JWT_SECRET,
  MONGODB_URI: process.env.MONGODB_URI,
  NODE_ENV: process.env.NODE_ENV,
}
const originalUserMethods = {
  create: User.create,
  exists: User.exists,
  findById: User.findById,
  findOne: User.findOne,
}

before(() => {
  process.env.NODE_ENV = 'test'
  process.env.CLIENT_ORIGINS = frontendOrigin
  process.env.JWT_SECRET = randomBytes(48).toString('base64url')

  User.exists = async ({ email }) =>
    users.some((user) => user.email === email) ? { _id: new mongoose.Types.ObjectId() } : null
  User.create = async (data) => {
    if (simulateUniqueIndexCollision) {
      throw Object.assign(new Error('Duplicate key.'), { code: 11000 })
    }

    const user = {
      _id: new mongoose.Types.ObjectId(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    users.push(user)
    return user
  }
  User.findOne = ({ email }) => ({
    select: async () => users.find((user) => user.email === email) ?? null,
  })
  User.findById = (id) => ({
    select: () => ({
      lean: async () => {
        const user = users.find((entry) => entry._id.toString() === id.toString())
        if (!user) {
          return null
        }

        return {
          _id: user._id,
          name: user.name,
          email: user.email,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        }
      },
    }),
  })

  app = createApp()
})

beforeEach(() => {
  users.length = 0
  simulateUniqueIndexCollision = false
})

after(() => {
  User.create = originalUserMethods.create
  User.exists = originalUserMethods.exists
  User.findById = originalUserMethods.findById
  User.findOne = originalUserMethods.findOne

  for (const [key, value] of Object.entries(originalEnvironment)) {
    if (value === undefined) {
      delete process.env[key]
    } else {
      process.env[key] = value
    }
  }
})

test('registration hashes passwords and returns a credentialed HttpOnly cookie', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .set('Origin', frontendOrigin)
    .send({ ...validRegistration, email: ' PERSON@example.com ' })

  assert.equal(response.status, 201)
  assert.equal(response.body.user.email, 'person@example.com')
  assert.equal(response.body.user.name, validRegistration.name)
  assert.equal(Object.hasOwn(response.body.user, 'passwordHash'), false)
  assert.equal(Object.hasOwn(response.body, 'token'), false)
  assert.equal(response.headers['access-control-allow-credentials'], 'true')
  assert.equal(response.headers['access-control-allow-origin'], frontendOrigin)

  const cookie = response.headers['set-cookie'][0]
  assert.match(cookie, new RegExp(`^${AUTH_COOKIE_NAME}=`))
  assert.match(cookie, /HttpOnly/i)
  assert.match(cookie, /SameSite=Lax/i)
  assert.doesNotMatch(cookie, /;\s*Secure/i)

  const storedUser = await User.findOne({ email: 'person@example.com' }).select(
    '+passwordHash',
  )
  assert.notEqual(storedUser.passwordHash, validRegistration.password)
  assert.equal(
    await bcrypt.compare(validRegistration.password, storedUser.passwordHash),
    true,
  )
})

test('duplicate email registration returns 409', async () => {
  await request(app).post('/api/auth/register').send(validRegistration).expect(201)

  const response = await request(app)
    .post('/api/auth/register')
    .send({ ...validRegistration, name: 'Another User' })

  assert.equal(response.status, 409)
  assert.equal(response.body.error, 'An account with that email already exists.')
})

test('duplicate-key races are converted to a conflict response', async () => {
  simulateUniqueIndexCollision = true

  const response = await request(app)
    .post('/api/auth/register')
    .send(validRegistration)

  assert.equal(response.status, 409)
  assert.equal(response.body.error, 'An account with that email already exists.')
})

test('invalid email and password values return validation errors', async () => {
  const invalidBodies = [
    { ...validRegistration, email: 'not-an-email' },
    { ...validRegistration, password: 'short' },
    { ...validRegistration, password: '💼'.repeat(19) },
  ]

  for (const body of invalidBodies) {
    const response = await request(app).post('/api/auth/register').send(body)
    assert.equal(response.status, 400)
    assert.equal(response.body.error, 'Request validation failed.')
    assert.ok(response.body.details.length > 0)
  }

  assert.equal(users.length, 0)
})

test('login succeeds with the correct password and rejects an incorrect password', async () => {
  await request(app).post('/api/auth/register').send(validRegistration).expect(201)

  const agent = request.agent(app)
  const loginResponse = await agent
    .post('/api/auth/login')
    .send(validRegistration)

  assert.equal(loginResponse.status, 200)
  assert.equal(loginResponse.body.user.email, validRegistration.email)
  assert.match(loginResponse.headers['set-cookie'][0], /HttpOnly/i)

  const invalidLogin = await request(app)
    .post('/api/auth/login')
    .send({ ...validRegistration, password: 'incorrect-password' })
  assert.equal(invalidLogin.status, 401)
  assert.equal(invalidLogin.body.error, 'Invalid email or password.')
})

test('protected current-user route rejects missing and invalid tokens', async () => {
  const missingToken = await request(app).get('/api/auth/me')
  assert.equal(missingToken.status, 401)

  const invalidToken = await request(app)
    .get('/api/auth/me')
    .set('Cookie', `${AUTH_COOKIE_NAME}=not-a-valid-jwt`)
  assert.equal(invalidToken.status, 401)
  assert.equal(invalidToken.body.error, 'Authentication required.')
})

test('current-user route returns the authenticated user without password data', async () => {
  const agent = request.agent(app)
  await agent.post('/api/auth/register').send(validRegistration).expect(201)

  const response = await agent.get('/api/auth/me')

  assert.equal(response.status, 200)
  assert.equal(response.body.user.email, validRegistration.email)
  assert.equal(response.body.user.name, validRegistration.name)
  assert.equal(Object.hasOwn(response.body.user, 'passwordHash'), false)
})

test('logout clears the authentication cookie and invalidates the session', async () => {
  const agent = request.agent(app)
  await agent.post('/api/auth/register').send(validRegistration).expect(201)

  const logoutResponse = await agent.post('/api/auth/logout')
  assert.equal(logoutResponse.status, 200)
  assert.match(logoutResponse.headers['set-cookie'][0], /Expires=Thu, 01 Jan 1970/i)

  const currentUserResponse = await agent.get('/api/auth/me')
  assert.equal(currentUserResponse.status, 401)
})

test('production cookies are Secure and cross-site, and untrusted origins are rejected', async () => {
  const originalNodeEnvironment = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'

  try {
    assert.equal(getAuthCookieOptions().secure, true)
    assert.equal(getAuthCookieOptions().sameSite, 'none')
    assert.equal(getClearAuthCookieOptions().httpOnly, true)
    assert.equal(Object.hasOwn(getClearAuthCookieOptions(), 'maxAge'), false)
  } finally {
    process.env.NODE_ENV = originalNodeEnvironment
  }

  const response = await request(app)
    .post('/api/auth/register')
    .set('Origin', 'https://untrusted.example')
    .send(validRegistration)
  assert.equal(response.status, 403)
})

test('user schema uses timestamps and excludes password hashes from serialization', () => {
  assert.equal(User.schema.options.timestamps, true)
  assert.equal(User.schema.path('email').options.unique, true)
  assert.equal(User.schema.path('passwordHash').options.select, false)

  const user = new User({
    name: validRegistration.name,
    email: validRegistration.email,
    passwordHash: 'hashed-password',
  })

  assert.equal(Object.hasOwn(user.toJSON(), 'passwordHash'), false)
})
