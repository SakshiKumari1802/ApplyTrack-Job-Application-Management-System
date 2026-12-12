import { beforeEach, describe, expect, it, vi } from 'vitest'
import apiClient from './apiClient.js'

describe('configured API client', () => {
  beforeEach(() => {
    expect(apiClient.defaults.withCredentials).toBe(true)
  })

  it('signals an expired session for protected API responses but not failed login', async () => {
    const originalAdapter = apiClient.defaults.adapter
    const onExpired = vi.fn()
    window.addEventListener('applytrack:session-expired', onExpired)
    apiClient.defaults.adapter = async (config) => {
      throw {
        config,
        response: { status: 401, data: { error: 'Authentication required.' } },
      }
    }

    try {
      await expect(apiClient.get('/applications')).rejects.toMatchObject({
        response: { status: 401 },
      })
      expect(onExpired).toHaveBeenCalledTimes(1)

      onExpired.mockClear()
      await expect(apiClient.post('/auth/login', {})).rejects.toMatchObject({
        response: { status: 401 },
      })
      expect(onExpired).not.toHaveBeenCalled()
    } finally {
      apiClient.defaults.adapter = originalAdapter
      window.removeEventListener('applytrack:session-expired', onExpired)
    }
  })
})
