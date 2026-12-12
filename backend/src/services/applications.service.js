import mongoose from 'mongoose'
import JobApplication from '../models/JobApplication.js'
import { AppError } from '../utils/AppError.js'

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const assertValidId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError(400, 'Application id must be a valid ObjectId.')
  }
}

const findOwnedApplication = async (userId, id) => {
  assertValidId(id)
  const application = await JobApplication.findOne({ _id: id, user: userId }).lean()

  if (!application) {
    throw new AppError(404, 'Application not found.')
  }

  return application
}

export const createApplication = (userId, data) =>
  JobApplication.create({
    ...data,
    user: new mongoose.Types.ObjectId(userId),
  })

export const listApplications = async (userId, options) => {
  const { search, status, page, limit, sortBy, sortOrder } = options
  const filter = { user: new mongoose.Types.ObjectId(userId) }

  if (status) {
    filter.status = status
  }

  if (search) {
    const searchPattern = new RegExp(escapeRegex(search), 'i')
    filter.$or = [
      { companyName: searchPattern },
      { jobRole: searchPattern },
    ]
  }

  const direction = sortOrder === 'asc' ? 1 : -1
  const sort = { [sortBy]: direction, _id: direction }
  const [applications, total] = await Promise.all([
    JobApplication.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    JobApplication.countDocuments(filter),
  ])

  return {
    applications,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export const getApplication = (userId, id) => findOwnedApplication(userId, id)

export const updateApplication = async (userId, id, changes) => {
  assertValidId(id)

  const application = await JobApplication.findOneAndUpdate(
    { _id: id, user: userId },
    changes,
    { new: true, runValidators: true },
  ).lean()

  if (!application) {
    throw new AppError(404, 'Application not found.')
  }

  return application
}

export const deleteApplication = async (userId, id) => {
  assertValidId(id)

  const application = await JobApplication.findOneAndDelete({
    _id: id,
    user: userId,
  }).lean()

  if (!application) {
    throw new AppError(404, 'Application not found.')
  }
}
