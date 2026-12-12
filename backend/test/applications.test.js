import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import request from 'supertest'
import { after, before, beforeEach, test } from 'node:test'
import {
  AUTH_COOKIE_NAME,
  createAccessToken,
} from '../src/config/auth.js'
import { APPLICATION_STATUSES } from '../src/constants/applicationStatus.js'
import createApp from '../src/app.js'
import JobApplication from '../src/models/JobApplication.js'

const users = {
  primary: new mongoose.Types.ObjectId(),
  secondary: new mongoose.Types.ObjectId(),
}
const applications = []
let app

const originalEnvironment = {
  CLIENT_ORIGINS: process.env.CLIENT_ORIGINS,
  JWT_SECRET: process.env.JWT_SECRET,
  NODE_ENV: process.env.NODE_ENV,
}
const originalModelMethods = {
  aggregate: JobApplication.aggregate,
  countDocuments: JobApplication.countDocuments,
  create: JobApplication.create,
  find: JobApplication.find,
  findOne: JobApplication.findOne,
  findOneAndDelete: JobApplication.findOneAndDelete,
  findOneAndUpdate: JobApplication.findOneAndUpdate,
}

const sameId = (left, right) => left?.toString() === right?.toString()

const matchesFilter = (application, filter) => {
  if (filter.user && !sameId(application.user, filter.user)) {
    return false
  }
  if (filter._id && !sameId(application._id, filter._id)) {
    return false
  }
  if (filter.status && application.status !== filter.status) {
    return false
  }
  if (
    filter.interviewDate?.$gte &&
    (!application.interviewDate ||
      new Date(application.interviewDate) < filter.interviewDate.$gte)
  ) {
    return false
  }
  if (
    filter.$or &&
    !filter.$or.some((condition) =>
      Object.entries(condition).some(([field, expression]) =>
        expression.test(application[field]),
      ),
    )
  ) {
    return false
  }

  return true
}

const createQuery = (getValue) => ({
  lean: async () => getValue(),
})

const requestAs = (method, path, userId = users.primary) =>
  request(app)
    [method](path)
    .set(
      'Cookie',
      `${AUTH_COOKIE_NAME}=${createAccessToken(userId)}`,
    )

const submitApplication = async (data, userId = users.primary) => {
  const response = await requestAs('post', '/api/applications', userId).send(data)
  assert.equal(response.status, 201, JSON.stringify(response.body))
  return response.body.application
}

before(() => {
  process.env.NODE_ENV = 'test'
  process.env.CLIENT_ORIGINS = 'http://localhost:5173'
  process.env.JWT_SECRET = randomBytes(48).toString('base64url')

  JobApplication.create = async (data) => {
    const now = new Date()
    const application = {
      _id: new mongoose.Types.ObjectId(),
      user: data.user,
      companyName: data.companyName,
      jobRole: data.jobRole,
      status: data.status ?? 'Applied',
      applicationDate: data.applicationDate ?? now,
      interviewDate: data.interviewDate ?? null,
      notes: data.notes ?? '',
      createdAt: now,
      updatedAt: now,
    }
    applications.push(application)
    return application
  }
  JobApplication.find = (filter) => {
    let result = applications.filter((application) =>
      matchesFilter(application, filter),
    )
    let sort = {}
    let offset = 0
    let limit = result.length

    const query = {
      sort(value) {
        sort = value
        return query
      },
      skip(value) {
        offset = value
        return query
      },
      limit(value) {
        limit = value
        return query
      },
      lean: async () => {
        result = [...result].sort((left, right) => {
          for (const [field, direction] of Object.entries(sort)) {
            const leftValue =
              left[field] instanceof Date
                ? left[field].getTime()
                : left[field]?.toString() ?? ''
            const rightValue =
              right[field] instanceof Date
                ? right[field].getTime()
                : right[field]?.toString() ?? ''
            if (leftValue !== rightValue) {
              return (leftValue < rightValue ? -1 : 1) * direction
            }
          }
          return 0
        })

        return result.slice(offset, offset + limit)
      },
    }

    return query
  }
  JobApplication.countDocuments = async (filter) =>
    applications.filter((application) => matchesFilter(application, filter))
      .length
  JobApplication.findOne = (filter) =>
    createQuery(
      () =>
        applications.find((application) =>
          matchesFilter(application, filter),
        ) ?? null,
    )
  JobApplication.findOneAndUpdate = (filter, changes) =>
    createQuery(() => {
      const application = applications.find((entry) =>
        matchesFilter(entry, filter),
      )
      if (!application) {
        return null
      }

      Object.assign(application, changes, { updatedAt: new Date() })
      return application
    })
  JobApplication.findOneAndDelete = (filter) =>
    createQuery(() => {
      const index = applications.findIndex((entry) =>
        matchesFilter(entry, filter),
      )
      if (index < 0) {
        return null
      }

      return applications.splice(index, 1)[0]
    })
  JobApplication.aggregate = async (pipeline) => {
    const userId = pipeline[0].$match.user
    const matchingApplications = applications.filter((application) =>
      sameId(application.user, userId),
    )
    const groups = new Map()

    for (const application of matchingApplications) {
      groups.set(
        application.status,
        (groups.get(application.status) ?? 0) + 1,
      )
    }

    const upcomingMatch = pipeline[1].$facet.upcomingInterviews[0].$match
    const upcomingCount = matchingApplications.filter(
      (application) =>
        application.status === upcomingMatch.status &&
        application.interviewDate >= upcomingMatch.interviewDate.$gte,
    ).length

    return [
      {
        statusCounts: [...groups].map(([_id, count]) => ({ _id, count })),
        upcomingInterviews: upcomingCount ? [{ count: upcomingCount }] : [],
      },
    ]
  }

  app = createApp()
})

beforeEach(() => {
  applications.length = 0
})

after(() => {
  JobApplication.aggregate = originalModelMethods.aggregate
  JobApplication.countDocuments = originalModelMethods.countDocuments
  JobApplication.create = originalModelMethods.create
  JobApplication.find = originalModelMethods.find
  JobApplication.findOne = originalModelMethods.findOne
  JobApplication.findOneAndDelete = originalModelMethods.findOneAndDelete
  JobApplication.findOneAndUpdate = originalModelMethods.findOneAndUpdate

  for (const [key, value] of Object.entries(originalEnvironment)) {
    if (value === undefined) {
      delete process.env[key]
    } else {
      process.env[key] = value
    }
  }
})

test('authenticated user can create, read, update, list and delete applications', async () => {
  const createResponse = await requestAs('post', '/api/applications')
    .send({
      companyName: '  Acme Labs  ',
      jobRole: 'Frontend Engineer',
      applicationDate: '2025-04-14',
      interviewDate: null,
      notes: '  Follow up next week.  ',
    })

  assert.equal(createResponse.status, 201)
  const created = createResponse.body.application
  assert.equal(created.companyName, 'Acme Labs')
  assert.equal(created.status, 'Applied')
  assert.equal(created.notes, 'Follow up next week.')
  assert.equal(created.applicationDate, '2025-04-14T00:00:00.000Z')
  assert.equal(Object.hasOwn(created, 'user'), false)

  const createdStats = await requestAs('get', '/api/dashboard/stats')
  assert.equal(createdStats.body.totalApplications, 1)
  assert.equal(createdStats.body.statusCounts.Applied, 1)

  const listResponse = await requestAs('get', '/api/applications')
  assert.equal(listResponse.status, 200)
  assert.equal(listResponse.body.applications.length, 1)
  assert.equal(listResponse.body.pagination.total, 1)

  const getResponse = await requestAs(
    'get',
    `/api/applications/${created.id}`,
  )
  assert.equal(getResponse.status, 200)
  assert.equal(getResponse.body.application.id, created.id)

  const updateResponse = await requestAs(
    'put',
    `/api/applications/${created.id}`,
  ).send({ status: 'Interview', interviewDate: '2025-04-20' })
  assert.equal(updateResponse.status, 200)
  assert.equal(updateResponse.body.application.status, 'Interview')
  assert.equal(
    updateResponse.body.application.interviewDate,
    '2025-04-20T00:00:00.000Z',
  )
  const updatedStats = await requestAs('get', '/api/dashboard/stats')
  assert.equal(updatedStats.body.totalApplications, 1)
  assert.equal(updatedStats.body.statusCounts.Applied, 0)
  assert.equal(updatedStats.body.statusCounts.Interview, 1)

  const deleteResponse = await requestAs(
    'delete',
    `/api/applications/${created.id}`,
  )
  assert.equal(deleteResponse.status, 204)
  const deletedStats = await requestAs('get', '/api/dashboard/stats')
  assert.equal(deletedStats.body.totalApplications, 0)

  const missingResponse = await requestAs(
    'get',
    `/api/applications/${created.id}`,
  )
  assert.equal(missingResponse.status, 404)
})

test('application validation rejects invalid fields and dates', async () => {
  const invalidBodies = [
    { companyName: '', jobRole: 'Engineer' },
    { companyName: 'Acme', jobRole: 'Engineer', status: 'Pending' },
    { companyName: 'Acme', jobRole: 'Engineer', applicationDate: '2025-02-30' },
    { companyName: 'Acme', jobRole: 'Engineer', interviewDate: 'not-a-date' },
    { companyName: 'Acme', jobRole: 'Engineer', notes: 'n'.repeat(5001) },
  ]

  for (const body of invalidBodies) {
    const response = await requestAs('post', '/api/applications').send(body)
    assert.equal(response.status, 400)
    assert.equal(response.body.error, 'Request validation failed.')
  }

  const emptyUpdate = await requestAs(
    'put',
    `/api/applications/${new mongoose.Types.ObjectId()}`,
  ).send({})
  assert.equal(emptyUpdate.status, 400)
  assert.equal(applications.length, 0)
})

test('search, status filtering, sorting and pagination operate on the user’s records', async () => {
  const seed = [
    {
      companyName: 'Acme Labs',
      jobRole: 'Software Engineer',
      status: 'Applied',
      applicationDate: '2025-01-03',
    },
    {
      companyName: 'Acme Labs',
      jobRole: 'Product Designer',
      status: 'Assessment',
      applicationDate: '2025-01-01',
    },
    {
      companyName: 'Beta Corp',
      jobRole: 'Senior Engineer',
      status: 'Interview',
      applicationDate: '2025-01-02',
    },
    {
      companyName: 'Gamma Inc',
      jobRole: 'UX Designer',
      status: 'Rejected',
      applicationDate: '2025-01-04',
    },
  ]

  for (const data of seed) {
    await submitApplication(data)
  }
  await submitApplication(
    {
      companyName: 'Acme Other',
      jobRole: 'Engineer',
      status: 'Applied',
    },
    users.secondary,
  )

  const companySearch = await requestAs(
    'get',
    '/api/applications?search=acme',
  )
  assert.equal(companySearch.body.pagination.total, 2)

  const roleSearch = await requestAs(
    'get',
    '/api/applications?search=designer',
  )
  assert.equal(roleSearch.body.pagination.total, 2)

  const escapedSearch = await requestAs(
    'get',
    '/api/applications?search=.*',
  )
  assert.equal(escapedSearch.body.pagination.total, 0)

  const statusFilter = await requestAs(
    'get',
    '/api/applications?status=Applied',
  )
  assert.equal(statusFilter.body.pagination.total, 1)

  const page = await requestAs(
    'get',
    '/api/applications?sortBy=applicationDate&sortOrder=asc&page=2&limit=2',
  )
  assert.equal(page.body.pagination.total, 4)
  assert.equal(page.body.pagination.totalPages, 2)
  assert.deepEqual(
    page.body.applications.map((application) => application.companyName),
    ['Acme Labs', 'Gamma Inc'],
  )
})

test('users cannot read, update or delete another user’s application', async () => {
  const application = await submitApplication({
    companyName: 'Private Company',
    jobRole: 'Engineer',
  })

  const getResponse = await requestAs(
    'get',
    `/api/applications/${application.id}`,
    users.secondary,
  )
  assert.equal(getResponse.status, 404)

  const updateResponse = await requestAs(
    'put',
    `/api/applications/${application.id}`,
    users.secondary,
  ).send({ status: 'Selected' })
  assert.equal(updateResponse.status, 404)

  const deleteResponse = await requestAs(
    'delete',
    `/api/applications/${application.id}`,
    users.secondary,
  )
  assert.equal(deleteResponse.status, 404)

  const listResponse = await requestAs(
    'get',
    '/api/applications',
    users.secondary,
  )
  assert.equal(listResponse.body.pagination.total, 0)

  const ownerResponse = await requestAs(
    'get',
    `/api/applications/${application.id}`,
  )
  assert.equal(ownerResponse.status, 200)
  assert.equal(applications.length, 1)
})

test('application and dashboard routes require authentication', async () => {
  const applicationsResponse = await request(app).get('/api/applications')
  const dashboardResponse = await request(app).get('/api/dashboard/stats')
  const interviewsResponse = await request(app).get(
    '/api/dashboard/upcoming-interviews',
  )

  assert.equal(applicationsResponse.status, 401)
  assert.equal(dashboardResponse.status, 401)
  assert.equal(interviewsResponse.status, 401)
})

test('upcoming interviews exclude past records before limiting and are user-scoped', async () => {
  const startOfToday = new Date()
  startOfToday.setUTCHours(0, 0, 0, 0)

  for (let index = 0; index < 105; index += 1) {
    applications.push({
      _id: new mongoose.Types.ObjectId(),
      user: users.primary,
      companyName: `Past interview ${index}`,
      jobRole: 'Engineer',
      status: 'Interview',
      interviewDate: new Date(startOfToday.getTime() - (105 - index) * 86400000),
      notes: '',
    })
  }

  for (let index = 0; index < 7; index += 1) {
    applications.push({
      _id: new mongoose.Types.ObjectId(),
      user: users.primary,
      companyName: `Future interview ${index}`,
      jobRole: 'Engineer',
      status: 'Interview',
      interviewDate: new Date(startOfToday.getTime() + index * 86400000),
      notes: '',
    })
  }
  applications.push({
    _id: new mongoose.Types.ObjectId(),
    user: users.secondary,
    companyName: 'Another user interview',
    jobRole: 'Engineer',
    status: 'Interview',
    interviewDate: new Date(startOfToday.getTime() + 86400000),
    notes: '',
  })

  const response = await requestAs(
    'get',
    '/api/dashboard/upcoming-interviews',
  )

  assert.equal(response.status, 200)
  assert.deepEqual(
    response.body.applications.map((application) => application.companyName),
    [
      'Future interview 0',
      'Future interview 1',
      'Future interview 2',
      'Future interview 3',
      'Future interview 4',
    ],
  )
  assert.equal(response.body.applications[0].id, applications[105]._id.toString())
  assert.equal(Object.hasOwn(response.body.applications[0], 'user'), false)
})

test('dashboard statistics include zero statuses and upcoming interviews for this user', async () => {
  const futureInterviewDate = new Date(Date.now() + 24 * 60 * 60 * 1000)
    .toISOString()

  await submitApplication({ companyName: 'A', jobRole: 'Role', status: 'Applied' })
  await submitApplication({
    companyName: 'B',
    jobRole: 'Role',
    status: 'Assessment',
  })
  await submitApplication({
    companyName: 'C',
    jobRole: 'Role',
    status: 'Interview',
    interviewDate: futureInterviewDate,
  })
  await submitApplication({
    companyName: 'Today Interview',
    jobRole: 'Role',
    status: 'Interview',
    interviewDate: new Date().toISOString().slice(0, 10),
  })
  await submitApplication({
    companyName: 'D',
    jobRole: 'Role',
    status: 'Interview',
    interviewDate: '2020-01-01',
  })
  await submitApplication({
    companyName: 'E',
    jobRole: 'Role',
    status: 'Rejected',
  })
  await submitApplication(
    {
      companyName: 'Other User',
      jobRole: 'Role',
      status: 'Selected',
    },
    users.secondary,
  )

  const response = await requestAs('get', '/api/dashboard/stats')

  assert.equal(response.status, 200)
  assert.equal(response.body.totalApplications, 6)
  assert.equal(response.body.upcomingInterviews, 2)
  assert.deepEqual(Object.keys(response.body.statusCounts), [
    ...APPLICATION_STATUSES,
  ])
  assert.deepEqual(response.body.statusCounts, {
    Applied: 1,
    Assessment: 1,
    Interview: 3,
    Selected: 0,
    Rejected: 1,
  })
})

test('invalid ids and list query parameters return 400', async () => {
  const badId = await requestAs('get', '/api/applications/not-an-object-id')
  assert.equal(badId.status, 400)

  const badPage = await requestAs('get', '/api/applications?page=0')
  assert.equal(badPage.status, 400)

  const badSort = await requestAs(
    'get',
    '/api/applications?sortBy=password',
  )
  assert.equal(badSort.status, 400)
})

test('client cannot assign an application to another user', async () => {
  const application = await submitApplication({
    companyName: 'Assigned by server',
    jobRole: 'Engineer',
    user: users.secondary.toString(),
  })

  assert.equal(applications.length, 1)
  assert.equal(sameId(applications[0].user, users.primary), true)
  assert.equal(
    (await requestAs('get', `/api/applications/${application.id}`, users.secondary))
      .status,
    404,
  )
})

test('job application model requires an owner and indexes user-scoped queries', () => {
  assert.equal(JobApplication.schema.path('user').isRequired, true)
  assert.equal(JobApplication.schema.path('user').options.ref, 'User')
  assert.deepEqual(
    JobApplication.schema.indexes().map(([fields]) => fields),
    [
      { user: 1, createdAt: -1 },
      { user: 1, status: 1, applicationDate: -1 },
      { user: 1, status: 1, interviewDate: 1 },
    ],
  )
})
