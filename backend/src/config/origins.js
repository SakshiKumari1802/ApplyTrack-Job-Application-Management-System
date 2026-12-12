export const getAllowedOrigins = () => {
  const configuredOrigins = process.env.CLIENT_ORIGINS

  if (configuredOrigins) {
    return configuredOrigins
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  }

  return process.env.NODE_ENV === 'production'
    ? []
    : ['http://localhost:5173']
}
