import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import createApp from '../src/app.js'

test('health route and centralized middleware behave as expected', async () => {
  const previousClientOrigins = process.env.CLIENT_ORIGINS
  process.env.CLIENT_ORIGINS = 'http://localhost:5173'

  const server = createApp().listen(0)
  await once(server, 'listening')

  try {
    const address = server.address()
    const baseUrl = `http://127.0.0.1:${address.port}`

    const healthResponse = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    })
    assert.equal(healthResponse.status, 503)
    assert.equal(
      healthResponse.headers.get('access-control-allow-origin'),
      'http://localhost:5173',
    )
    assert.deepEqual(await healthResponse.json(), {
      status: 'unavailable',
      database: 'disconnected',
    })

    const missingResponse = await fetch(`${baseUrl}/api/missing`)
    assert.equal(missingResponse.status, 404)
    assert.deepEqual(await missingResponse.json(), { error: 'Route not found.' })

    const malformedResponse = await fetch(`${baseUrl}/api/health`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{',
    })
    assert.equal(malformedResponse.status, 400)

    const deniedOriginResponse = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://untrusted.example' },
    })
    assert.equal(
      deniedOriginResponse.headers.get('access-control-allow-origin'),
      null,
    )
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })

    if (previousClientOrigins === undefined) {
      delete process.env.CLIENT_ORIGINS
    } else {
      process.env.CLIENT_ORIGINS = previousClientOrigins
    }
  }
})
