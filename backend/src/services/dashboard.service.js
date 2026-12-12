import mongoose from 'mongoose'
import { APPLICATION_STATUSES } from '../constants/applicationStatus.js'
import JobApplication from '../models/JobApplication.js'

export const getDashboardStats = async (userId) => {
  const startOfToday = new Date()
  startOfToday.setUTCHours(0, 0, 0, 0)

  const [result = { statusCounts: [], upcomingInterviews: [] }] =
    await JobApplication.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId) } },
      {
        $facet: {
          statusCounts: [
            { $group: { _id: '$status', count: { $sum: 1 } } },
          ],
          upcomingInterviews: [
            {
              $match: {
                status: 'Interview',
                interviewDate: { $gte: startOfToday },
              },
            },
            { $count: 'count' },
          ],
        },
      },
    ])

  const statusCounts = Object.fromEntries(
    APPLICATION_STATUSES.map((status) => [status, 0]),
  )

  for (const row of result.statusCounts) {
    statusCounts[row._id] = row.count
  }

  return {
    totalApplications: Object.values(statusCounts).reduce(
      (total, count) => total + count,
      0,
    ),
    statusCounts,
    upcomingInterviews: result.upcomingInterviews[0]?.count ?? 0,
  }
}

export const getUpcomingInterviews = async (userId) => {
  const startOfToday = new Date()
  startOfToday.setUTCHours(0, 0, 0, 0)

  return JobApplication.find({
    user: new mongoose.Types.ObjectId(userId),
    status: 'Interview',
    interviewDate: { $gte: startOfToday },
  })
    .sort({ interviewDate: 1, _id: 1 })
    .limit(5)
    .lean()
}
