import { useEffect, useMemo, useState } from 'react'
import { BriefcaseBusiness, CalendarDays, CircleX, Trophy } from 'lucide-react'
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { Link } from 'react-router-dom'
import { ApplicationTable } from '../components/applications/ApplicationTable.jsx'
import { InlineError } from '../components/ui/InlineError.jsx'
import { LoadingState } from '../components/ui/LoadingState.jsx'
import { PageHeading } from '../components/ui/PageHeading.jsx'
import { StatCard } from '../components/ui/StatCard.jsx'
import { StatusBadge } from '../components/ui/StatusBadge.jsx'
import { APPLICATION_STATUSES } from '../constants/applicationStatus.js'
import { useAuth } from '../hooks/useAuth.js'
import { getDashboardData } from '../services/dashboardService.js'
import { getApiErrorMessage } from '../utils/apiError.js'
import { formatDate, isUpcomingDate } from '../utils/dates.js'

const chartColors = {
  Applied: '#536dfe',
  Assessment: '#8b5cf6',
  Interview: '#f0a34a',
  Selected: '#19a982',
  Rejected: '#e16c79',
}

const ChartLegend = ({ payload = [] }) => (
  <div className="chart-legend">
    {payload.map((item) => (
      <span className="chart-legend__item" key={item.value}>
        <i style={{ backgroundColor: item.color }} aria-hidden="true" />
        {item.value}
      </span>
    ))}
  </div>
)

function DashboardPage() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const { user } = useAuth()

  useEffect(() => {
    let active = true

    getDashboardData(user?.id ?? '')
      .then((result) => {
        if (active) {
          setDashboard(result)
          setError('')
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiErrorMessage(requestError, 'Could not load your dashboard.'))
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [reloadKey, user?.id])

  const reloadDashboard = () => {
    setError('')
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  const chartData = useMemo(
    () =>
      APPLICATION_STATUSES.map((status) => ({
        name: status,
        value: dashboard?.stats.statusCounts?.[status] ?? 0,
      })).filter((item) => item.value > 0),
    [dashboard],
  )

  const upcomingInterviews = useMemo(
    () =>
      (dashboard?.interviewApplications ?? [])
        .filter((application) => isUpcomingDate(application.interviewDate))
        .sort((left, right) =>
          (left.interviewDate ?? '').localeCompare(right.interviewDate ?? ''),
        )
        .slice(0, 5),
    [dashboard],
  )

  const stats = dashboard?.stats
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there'

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="YOUR JOB SEARCH"
        title={`Good to see you, ${firstName}.`}
        description="A clear view of your momentum and what’s coming next."
        action={
          <Link to="/applications" className="button button--primary">
            <BriefcaseBusiness size={17} aria-hidden="true" />
            View applications
          </Link>
        }
      />

      {error && <InlineError message={error} onRetry={reloadDashboard} />}
      {loading ? (
        <LoadingState label="Loading your dashboard…" />
      ) : dashboard ? (
        <>
          <section className="stats-grid" aria-label="Application statistics">
            <StatCard
              label="Total applications"
              value={stats.totalApplications}
              detail="Across your job search"
              Icon={BriefcaseBusiness}
              tone="blue"
            />
            <StatCard
              label="Interviews"
              value={stats.statusCounts.Interview}
              detail={`${stats.upcomingInterviews} upcoming`}
              Icon={CalendarDays}
              tone="purple"
            />
            <StatCard
              label="Offers received"
              value={stats.statusCounts.Selected}
              detail="Keep the momentum going"
              Icon={Trophy}
              tone="green"
            />
            <StatCard
              label="Not moving forward"
              value={stats.statusCounts.Rejected}
              detail="Every step is progress"
              Icon={CircleX}
              tone="rose"
            />
          </section>

          <section className="dashboard-grid">
            <article className="panel chart-panel">
              <div className="panel__heading">
                <div>
                  <span className="eyebrow">PIPELINE</span>
                  <h3>Application status</h3>
                </div>
                <span className="panel__subtle">
                  {stats.totalApplications} total
                </span>
              </div>
              {chartData.length ? (
                <div className="chart-content">
                  <div className="chart-wrap" aria-label="Application status pie chart">
                    <ResponsiveContainer width="100%" height={230}>
                      <PieChart>
                        <Pie
                          data={chartData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={66}
                          outerRadius={94}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {chartData.map((item) => (
                            <Cell key={item.name} fill={chartColors[item.name]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value, name) => [`${value}`, name]}
                          contentStyle={{
                            borderRadius: 12,
                            border: '1px solid #e8ebf2',
                            boxShadow: '0 12px 30px rgba(27, 38, 67, .12)',
                          }}
                        />
                        <Legend content={<ChartLegend />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="chart-center" aria-hidden="true">
                      <strong>{stats.totalApplications}</strong>
                      <span>applications</span>
                    </div>
                  </div>
                  <div className="chart-status-list">
                    {APPLICATION_STATUSES.map((status) => (
                      <div className="chart-status-row" key={status}>
                        <span className="chart-status-row__name">
                          <i style={{ backgroundColor: chartColors[status] }} />
                          {status}
                        </span>
                        <strong>{stats.statusCounts[status]}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="chart-empty">
                  <span className="chart-empty__art" aria-hidden="true">
                    <BriefcaseBusiness size={22} />
                  </span>
                  <strong>Your pipeline starts here</strong>
                  <p>Add your first application to see your progress.</p>
                  <Link to="/applications" className="text-link">Add an application →</Link>
                </div>
              )}
            </article>

            <article className="panel interview-panel">
              <div className="panel__heading">
                <div>
                  <span className="eyebrow">ON YOUR CALENDAR</span>
                  <h3>Upcoming interviews</h3>
                </div>
                <span className="panel__count">{stats.upcomingInterviews}</span>
              </div>
              {upcomingInterviews.length ? (
                <ul className="interview-list">
                  {upcomingInterviews.map((application) => (
                    <li className="interview-item" key={application.id}>
                      <div className="interview-item__date">
                        <span>{formatDate(application.interviewDate, { month: 'short' }).split(' ')[0]}</span>
                        <strong>{formatDate(application.interviewDate, { month: 'short' }).split(' ')[1]?.replace(',', '')}</strong>
                      </div>
                      <div className="interview-item__details">
                        <strong>{application.companyName}</strong>
                        <span>{application.jobRole}</span>
                      </div>
                      <StatusBadge status="Interview" />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="interview-empty">
                  <CalendarDays size={21} aria-hidden="true" />
                  <strong>No upcoming interviews</strong>
                  <p>Interview dates you add will appear here.</p>
                </div>
              )}
            </article>
          </section>

          <section className="panel recent-panel">
            <div className="panel__heading">
              <div>
                <span className="eyebrow">RECENT ACTIVITY</span>
                <h3>Latest applications</h3>
              </div>
              <Link to="/applications" className="text-link">
                View all <span aria-hidden="true">→</span>
              </Link>
            </div>
            <ApplicationTable
              applications={dashboard.recentApplications}
              compact
              emptyTitle="No applications yet"
              emptyDescription="Add your first role to start building your pipeline."
            />
          </section>
        </>
      ) : null}
    </div>
  )
}

export default DashboardPage
