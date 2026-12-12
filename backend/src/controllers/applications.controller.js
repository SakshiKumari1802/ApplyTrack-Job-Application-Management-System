import {
  createApplication,
  deleteApplication,
  getApplication,
  listApplications,
  updateApplication,
} from '../services/applications.service.js'
import { toPublicApplication } from '../utils/publicApplication.js'

export const create = async (request, response) => {
  const application = await createApplication(request.auth.userId, request.body)
  return response.status(201).json({
    application: toPublicApplication(application),
  })
}

export const list = async (request, response) => {
  const result = await listApplications(
    request.auth.userId,
    request.validatedQuery,
  )

  return response.status(200).json({
    ...result,
    applications: result.applications.map(toPublicApplication),
  })
}

export const getOne = async (request, response) => {
  const application = await getApplication(
    request.auth.userId,
    request.params.id,
  )

  return response.status(200).json({
    application: toPublicApplication(application),
  })
}

export const update = async (request, response) => {
  const application = await updateApplication(
    request.auth.userId,
    request.params.id,
    request.body,
  )

  return response.status(200).json({
    application: toPublicApplication(application),
  })
}

export const remove = async (request, response) => {
  await deleteApplication(request.auth.userId, request.params.id)
  return response.status(204).end()
}
