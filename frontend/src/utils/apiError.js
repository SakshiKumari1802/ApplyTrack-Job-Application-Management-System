export const getApiErrorMessage = (
  error,
  fallback = 'Something went wrong. Please try again.',
) => {
  const status = error.response?.status
  const responseData = error.response?.data

  if (status === 400) {
    return responseData?.details?.[0]?.message || responseData?.error || fallback
  }
  if (status === 404) {
    return responseData?.error || 'The requested item could not be found.'
  }
  if (status >= 500) {
    return 'The server is having trouble. Please try again shortly.'
  }
  if (responseData?.error) {
    return responseData.error
  }
  if (!error.response) {
    return 'Unable to reach the server. Check your connection and try again.'
  }

  return fallback
}
