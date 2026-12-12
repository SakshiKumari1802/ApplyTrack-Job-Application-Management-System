import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./apiClient.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

import apiClient from './apiClient.js'
import {
  createApplication,
  deleteApplication,
  getApplication,
  getApplications,
  updateApplication,
} from './applicationService.js'
import { getDashboardData } from './dashboardService.js'

describe('backend API service contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('uses the existing application CRUD endpoints and response envelopes', async () => {
    const application = { id: 'app-1', companyName: 'Northstar' }
    const listResponse = {
      applications: [application],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    }

    apiClient.get
      .mockResolvedValueOnce({ data: listResponse })
      .mockResolvedValueOnce({ data: { application } })
    apiClient.post.mockResolvedValueOnce({ data: { application } })
    apiClient.put.mockResolvedValueOnce({ data: { application } })
    apiClient.delete.mockResolvedValueOnce({ status: 204 })

    await expect(getApplications({ page: 1, status: 'Applied' })).resolves.toEqual(
      listResponse,
    )
    await expect(getApplication('app-1')).resolves.toEqual(application)
    await expect(createApplication({ companyName: 'Northstar' })).resolves.toEqual(
      application,
    )
    await expect(
      updateApplication('app-1', { status: 'Interview' }),
    ).resolves.toEqual(application)
    await expect(deleteApplication('app-1')).resolves.toBeUndefined()

    expect(apiClient.get).toHaveBeenNthCalledWith(1, '/applications', {
      params: { page: 1, status: 'Applied' },
    })
    expect(apiClient.get).toHaveBeenNthCalledWith(2, '/applications/app-1')
    expect(apiClient.post).toHaveBeenCalledWith('/applications', {
      companyName: 'Northstar',
    })
    expect(apiClient.put).toHaveBeenCalledWith('/applications/app-1', {
      status: 'Interview',
    })
    expect(apiClient.delete).toHaveBeenCalledWith('/applications/app-1')
  })

  it('deduplicates concurrent application list requests with identical filters', async () => {
    let resolveRequest
    apiClient.get.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve
      }),
    )
    const params = { page: 1, status: 'Applied' }

    const first = getApplications(params)
    const second = getApplications(params)

    expect(apiClient.get).toHaveBeenCalledTimes(1)
    resolveRequest({ data: { applications: [], pagination: {} } })
    await expect(Promise.all([first, second])).resolves.toEqual([
      { applications: [], pagination: {} },
      { applications: [], pagination: {} },
    ])
  })

  it('uses actual dashboard and application list contracts for dashboard data', async () => {
    const stats = {
      totalApplications: 4,
      statusCounts: {
        Applied: 1,
        Assessment: 0,
        Interview: 1,
        Selected: 1,
        Rejected: 1,
      },
      upcomingInterviews: 1,
    }
    const recent = {
      applications: [{ id: 'recent' }],
      pagination: { page: 1, limit: 5, total: 4, totalPages: 1 },
    }
    const interviews = { applications: [{ id: 'interview' }] }

    apiClient.get.mockImplementation((path) => {
      if (path === '/dashboard/stats') {
        return Promise.resolve({ data: stats })
      }
      if (path === '/dashboard/upcoming-interviews') {
        return Promise.resolve({ data: interviews })
      }
      return Promise.resolve({ data: recent })
    })

    await expect(getDashboardData()).resolves.toEqual({
      stats,
      recentApplications: recent.applications,
      interviewApplications: interviews.applications,
    })

    expect(apiClient.get).toHaveBeenCalledWith('/dashboard/stats')
    expect(apiClient.get).toHaveBeenCalledWith('/applications', {
      params: {
        page: 1,
        limit: 5,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      },
    })
    expect(apiClient.get).toHaveBeenCalledWith('/dashboard/upcoming-interviews')
  })

  it('deduplicates concurrent dashboard loads and requests upcoming interviews once', async () => {
    apiClient.get.mockImplementation((path) => {
      if (path === '/dashboard/stats') {
        return Promise.resolve({
          data: {
            totalApplications: 0,
            statusCounts: {},
            upcomingInterviews: 0,
          },
        })
      }
      if (path === '/dashboard/upcoming-interviews') {
        return Promise.resolve({ data: { applications: [] } })
      }
      return Promise.resolve({
        data: { applications: [], pagination: { page: 1, limit: 5 } },
      })
    })

    const [first, second] = await Promise.all([
      getDashboardData(),
      getDashboardData(),
    ])

    expect(first).toEqual(second)
    expect(apiClient.get).toHaveBeenCalledTimes(3)
    expect(apiClient.get).toHaveBeenCalledWith('/dashboard/stats')
    expect(apiClient.get).toHaveBeenCalledWith('/applications', {
      params: {
        page: 1,
        limit: 5,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      },
    })
    expect(apiClient.get).toHaveBeenCalledWith('/dashboard/upcoming-interviews')
  })

  it('keeps in-flight dashboard requests isolated between user accounts', async () => {
    apiClient.get.mockImplementation((path) => {
      if (path === '/dashboard/stats') {
        return Promise.resolve({
          data: { totalApplications: 0, statusCounts: {}, upcomingInterviews: 0 },
        })
      }
      if (path === '/dashboard/upcoming-interviews') {
        return Promise.resolve({ data: { applications: [] } })
      }
      return Promise.resolve({
        data: { applications: [], pagination: { page: 1, limit: 5 } },
      })
    })

    await Promise.all([getDashboardData('user-a'), getDashboardData('user-b')])

    expect(apiClient.get).toHaveBeenCalledTimes(6)
  })
})
