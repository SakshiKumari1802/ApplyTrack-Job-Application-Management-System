import {
  getDashboardStats,
  getUpcomingInterviews,
} from '../services/dashboard.service.js'
import { toPublicApplication } from '../utils/publicApplication.js'

export const stats = async (request, response) => {
  const result = await getDashboardStats(request.auth.userId)
  return response.status(200).json(result)
}

export const upcomingInterviews = async (request, response) => {
  const applications = await getUpcomingInterviews(request.auth.userId)
  return response.status(200).json({
    applications: applications.map(toPublicApplication),
  })
}
