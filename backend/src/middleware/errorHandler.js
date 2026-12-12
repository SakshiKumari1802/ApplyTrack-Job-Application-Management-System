export const errorHandler = (error, request, response, next) => {
  if (response.headersSent) {
    return next(error)
  }

  const requestedStatus = error.statusCode ?? error.status
  let statusCode =
    Number.isInteger(requestedStatus) && requestedStatus >= 400 && requestedStatus < 600
      ? requestedStatus
      : 500

  if (error.code === 11000) {
    statusCode = 409
  } else if (error.name === 'ValidationError' || error.name === 'CastError') {
    statusCode = 400
  }

  if (statusCode >= 500) {
    console.error(`Unhandled request error (${error.name}).`)
  }

  const body = {
    error:
      statusCode >= 500
        ? 'Internal server error'
        : statusCode === 409 && error.code === 11000
          ? 'A record with that value already exists.'
          : statusCode === 400 &&
              (error.name === 'ValidationError' || error.name === 'CastError')
            ? 'Request data is invalid.'
            : error.message,
  }

  if (Array.isArray(error.details) && statusCode < 500) {
    body.details = error.details
  }

  return response.status(statusCode).json(body)
}
