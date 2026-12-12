import apiClient from './apiClient.js'
import { getApplications } from './applicationService.js'

const pendingDashboardRequests = new Map()

export const invalidateDashboardData = (userId = '') => {
  pendingDashboardRequests.delete(userId)
}

export const getDashboardData = (userId = '') => {
  const pendingRequest = pendingDashboardRequests.get(userId)

  if (pendingRequest) {
    return pendingRequest
  }

  const request = Promise.all([
    apiClient.get('/dashboard/stats'),
    getApplications(
      {
        page: 1,
        limit: 5,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      },
      userId,
    ),
    apiClient.get('/dashboard/upcoming-interviews'),
  ]).then(([statsResponse, recent, interviewsResponse]) => ({
    stats: statsResponse.data,
    recentApplications: recent.applications,
    interviewApplications: interviewsResponse.data.applications,
  }))

  pendingDashboardRequests.set(userId, request)
  request.then(
    () => {
      if (pendingDashboardRequests.get(userId) === request) {
        pendingDashboardRequests.delete(userId)
      }
    },
    () => {
      if (pendingDashboardRequests.get(userId) === request) {
        pendingDashboardRequests.delete(userId)
      }
    },
  )

  return request
}
