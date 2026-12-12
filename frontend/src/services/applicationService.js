import apiClient from './apiClient.js'

const pendingListRequests = new Map()

export const invalidateApplicationListRequests = (userId = '') => {
  for (const key of pendingListRequests.keys()) {
    if (JSON.parse(key)[0] === userId) {
      pendingListRequests.delete(key)
    }
  }
}

export const getApplications = (params = {}, userId = '') => {
  const key = JSON.stringify([userId, params])
  const pendingRequest = pendingListRequests.get(key)

  if (pendingRequest) {
    return pendingRequest
  }

  const request = apiClient
    .get('/applications', { params })
    .then((response) => response.data)
    .finally(() => {
      if (pendingListRequests.get(key) === request) {
        pendingListRequests.delete(key)
      }
    })

  pendingListRequests.set(key, request)
  return request
}

export const getApplication = async (id) => {
  const response = await apiClient.get(`/applications/${encodeURIComponent(id)}`)
  return response.data.application
}

export const createApplication = async (data) => {
  const response = await apiClient.post('/applications', data)
  return response.data.application
}

export const updateApplication = async (id, data) => {
  const response = await apiClient.put(
    `/applications/${encodeURIComponent(id)}`,
    data,
  )
  return response.data.application
}

export const deleteApplication = async (id) => {
  await apiClient.delete(`/applications/${encodeURIComponent(id)}`)
}
