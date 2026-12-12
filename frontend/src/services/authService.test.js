import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./apiClient.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

import apiClient from './apiClient.js'
import { getCurrentUser } from './authService.js'

describe('authentication service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shares an in-flight session bootstrap request', async () => {
    let resolveRequest
    apiClient.get.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve
      }),
    )

    const first = getCurrentUser()
    const second = getCurrentUser()

    expect(apiClient.get).toHaveBeenCalledTimes(1)
    expect(apiClient.get).toHaveBeenCalledWith('/auth/me')

    resolveRequest({ data: { user: { id: 'user-1' } } })
    await expect(Promise.all([first, second])).resolves.toEqual([
      { id: 'user-1' },
      { id: 'user-1' },
    ])
  })
})
