import apiClient from './apiClient.js'

let currentUserRequest

export const register = async (data) => {
  const response = await apiClient.post('/auth/register', data)
  return response.data.user
}

export const login = async (data) => {
  const response = await apiClient.post('/auth/login', data)
  return response.data.user
}

export const getCurrentUser = () => {
  if (!currentUserRequest) {
    currentUserRequest = apiClient
      .get('/auth/me')
      .then((response) => response.data.user)
      .finally(() => {
        currentUserRequest = undefined
      })
  }

  return currentUserRequest
}

export const logout = async () => {
  await apiClient.post('/auth/logout')
}
