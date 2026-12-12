import axios from 'axios'

const apiClient = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(
    /\/$/,
    '',
  ),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? ''
    const isAuthBootstrapOrForm = /\/auth\/(login|register|me|logout)(\?|$)/.test(
      url,
    )

    if (
      error.response?.status === 401 &&
      !isAuthBootstrapOrForm &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(new Event('applytrack:session-expired'))
    }

    return Promise.reject(error)
  },
)

export default apiClient
