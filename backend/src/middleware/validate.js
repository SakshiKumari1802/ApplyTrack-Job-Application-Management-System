import { AppError } from '../utils/AppError.js'

const validateSource = (schema, source, target) => (request, response, next) => {
  const result = schema.safeParse(request[source])
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }))

    return next(new AppError(400, 'Request validation failed.', details))
  }

  request[target] = result.data
  return next()
}

export const validate = (schema) => validateSource(schema, 'body', 'body')

export const validateQuery = (schema) =>
  validateSource(schema, 'query', 'validatedQuery')
