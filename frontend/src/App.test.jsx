import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'
import * as authService from './services/authService.js'
import * as applicationService from './services/applicationService.js'
import * as dashboardService from './services/dashboardService.js'

vi.mock('./services/authService.js', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}))

vi.mock('./services/applicationService.js', () => ({
  createApplication: vi.fn(),
  deleteApplication: vi.fn(),
  getApplication: vi.fn(),
  getApplications: vi.fn(),
  updateApplication: vi.fn(),
  invalidateApplicationListRequests: vi.fn(),
}))

vi.mock('./services/dashboardService.js', () => ({
  getDashboardData: vi.fn(),
  invalidateDashboardData: vi.fn(),
}))

const userProfile = {
  id: 'user-1',
  name: 'Sam Taylor',
  email: 'sam@example.com',
}

const emptyDashboard = {
  stats: {
    totalApplications: 0,
    statusCounts: {
      Applied: 0,
      Assessment: 0,
      Interview: 0,
      Selected: 0,
      Rejected: 0,
    },
    upcomingInterviews: 0,
  },
  recentApplications: [],
  interviewApplications: [],
}

const renderApp = (path = '/login') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  )

describe('ApplyTrack frontend flows', () => {
  let records

  beforeEach(() => {
    vi.clearAllMocks()
    records = []
    authService.getCurrentUser.mockRejectedValue({ response: { status: 401 } })
    authService.login.mockResolvedValue(userProfile)
    authService.register.mockResolvedValue(userProfile)
    authService.logout.mockResolvedValue(undefined)
    dashboardService.getDashboardData.mockResolvedValue(emptyDashboard)
    applicationService.getApplications.mockImplementation(async (params = {}) => ({
      applications: [...records],
      pagination: {
        page: params.page ?? 1,
        limit: params.limit ?? 10,
        total: records.length,
        totalPages: records.length ? 1 : 0,
      },
    }))
    applicationService.createApplication.mockImplementation(async (data) => {
      const application = {
        ...data,
        id: 'application-1',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      records.push(application)
      return application
    })
    applicationService.updateApplication.mockImplementation(async (id, changes) => {
      const index = records.findIndex((application) => application.id === id)
      records[index] = { ...records[index], ...changes }
      return records[index]
    })
    applicationService.deleteApplication.mockImplementation(async (id) => {
      records = records.filter((application) => application.id !== id)
    })
  })

  it('restores a protected session through /me', async () => {
    authService.getCurrentUser.mockResolvedValue(userProfile)

    renderApp('/applications')
    expect(
      await screen.findByRole('heading', { name: 'Applications', level: 1 }),
    ).toBeInTheDocument()
    expect(authService.getCurrentUser).toHaveBeenCalled()

    fireEvent(window, new Event('applytrack:session-expired'))
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('redirects an unauthenticated user from a protected route', async () => {
    renderApp('/applications')
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('logs out and returns the user to the login page', async () => {
    const user = userEvent.setup()
    authService.getCurrentUser.mockResolvedValue(userProfile)
    renderApp('/dashboard')

    await screen.findByRole(
      'heading',
      { name: 'Good to see you, Sam.' },
      { timeout: 5000 },
    )
    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(authService.logout).toHaveBeenCalled()
  })

  it('logs in and opens the dashboard', async () => {
    const user = userEvent.setup()
    renderApp('/login')
    await screen.findByLabelText('Email address')
    await user.type(screen.getByLabelText('Email address'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'secure-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByText('A clear view of your momentum and what’s coming next.'),
    ).toBeInTheDocument()
    expect(authService.getCurrentUser).toHaveBeenCalled()
    expect(authService.login).toHaveBeenCalledWith({
      email: 'sam@example.com',
      password: 'secure-password',
    })
  })

  it('registers a user after client-side password confirmation validation', async () => {
    const user = userEvent.setup()
    renderApp('/register')

    await screen.findByLabelText('Your name')
    await user.type(screen.getByLabelText('Your name'), 'Sam Taylor')
    await user.type(screen.getByLabelText('Email address'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'secure-password')
    await user.type(screen.getByLabelText('Confirm password'), 'different-password')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument()
    expect(authService.register).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('Confirm password'))
    await user.type(screen.getByLabelText('Confirm password'), 'secure-password')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(
      await screen.findByText('A clear view of your momentum and what’s coming next.'),
    ).toBeInTheDocument()
    expect(authService.register).toHaveBeenCalledWith({
      name: 'Sam Taylor',
      email: 'sam@example.com',
      password: 'secure-password',
    })
  })

  it('shows a useful login error from the authentication API', async () => {
    const user = userEvent.setup()
    authService.login.mockRejectedValue({
      response: { status: 401, data: { error: 'Invalid email or password.' } },
    })
    renderApp('/login')

    await screen.findByLabelText('Email address')
    await user.type(screen.getByLabelText('Email address'), 'sam@example.com')
    await user.type(screen.getByLabelText('Password'), 'secure-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password.',
    )
  })

  it('creates, edits, and deletes applications from the applications page', async () => {
    const user = userEvent.setup()
    authService.getCurrentUser.mockResolvedValue(userProfile)
    dashboardService.getDashboardData.mockImplementation(async () => {
      const statusCounts = {
        Applied: 0,
        Assessment: 0,
        Interview: 0,
        Selected: 0,
        Rejected: 0,
      }
      records.forEach((application) => {
        statusCounts[application.status] += 1
      })

      return {
        stats: {
          totalApplications: records.length,
          statusCounts,
          upcomingInterviews: 0,
        },
        recentApplications: [...records],
        interviewApplications: [],
      }
    })
    renderApp('/applications')

    await screen.findByText('Every opportunity, conversation, and next step in one place.')
    await user.click(screen.getByRole('button', { name: 'Add application' }))
    const createDialog = screen.getByRole('dialog', { name: 'Add an application' })

    await user.type(
      within(createDialog).getByPlaceholderText('e.g. Northstar Labs'),
      'Northstar Labs',
    )
    await user.type(
      within(createDialog).getByPlaceholderText('e.g. Product Designer'),
      'Product Designer',
    )
    await user.type(
      within(createDialog).getByLabelText(/^Notes/),
      'Recruiter call next week',
    )
    await user.click(
      within(createDialog).getByRole('button', { name: 'Add application' }),
    )

    expect(await screen.findByText('Northstar Labs')).toBeInTheDocument()
    expect(applicationService.createApplication).toHaveBeenCalledWith(
      expect.objectContaining({
        companyName: 'Northstar Labs',
        jobRole: 'Product Designer',
        status: 'Applied',
        notes: 'Recruiter call next week',
      }),
    )
    expect(applicationService.invalidateApplicationListRequests).toHaveBeenCalledWith(
      'user-1',
    )
    expect(dashboardService.invalidateDashboardData).toHaveBeenCalledWith('user-1')

    await user.click(
      screen.getByRole('button', { name: 'View Northstar Labs application' }),
    )
    const detailsDialog = screen.getByRole('dialog', { name: 'Application details' })
    expect(within(detailsDialog).getByText('Recruiter call next week')).toBeInTheDocument()
    await user.click(within(detailsDialog).getByRole('button', { name: 'Close' }))

    await user.click(screen.getByRole('link', { name: 'Dashboard' }))
    const totalCard = await screen.findByText('Total applications')
    expect(within(totalCard.closest('.stat-card')).getByText('1')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Applications' }))
    await screen.findByText('Northstar Labs')

    await user.click(
      screen.getByRole('button', { name: 'Edit Northstar Labs application' }),
    )
    const editDialog = screen.getByRole('dialog', { name: 'Edit application' })
    await user.selectOptions(within(editDialog).getByLabelText('Status'), 'Interview')
    await user.click(within(editDialog).getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByText('Interview', { selector: '.status-badge' }),
    ).toBeInTheDocument()
    expect(applicationService.updateApplication).toHaveBeenCalledWith(
      'application-1',
      expect.objectContaining({ status: 'Interview' }),
    )
    expect(dashboardService.invalidateDashboardData).toHaveBeenCalledTimes(2)

    await user.click(screen.getByRole('link', { name: 'Dashboard' }))
    const interviewCard = await screen.findByText('Interviews')
    expect(within(interviewCard.closest('.stat-card')).getByText('1')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Applications' }))
    await screen.findByText('Northstar Labs')

    await user.click(
      screen.getByRole('button', { name: 'Delete Northstar Labs application' }),
    )
    await user.click(screen.getByRole('button', { name: 'Delete', exact: true }))

    expect(await screen.findByText('Your pipeline is ready')).toBeInTheDocument()
    expect(applicationService.deleteApplication).toHaveBeenCalledWith('application-1')
    expect(dashboardService.invalidateDashboardData).toHaveBeenCalledTimes(3)

    await user.click(screen.getByRole('link', { name: 'Dashboard' }))
    const emptyTotalCard = await screen.findByText('Total applications')
    expect(within(emptyTotalCard.closest('.stat-card')).getByText('0')).toBeInTheDocument()
  })

  it('shows a useful empty state when an application search has no matches', async () => {
    const user = userEvent.setup()
    authService.getCurrentUser.mockResolvedValue(userProfile)
    records.push({
      id: 'application-1',
      companyName: 'Northstar Labs',
      jobRole: 'Designer',
      status: 'Applied',
      applicationDate: '2025-03-01T00:00:00.000Z',
      interviewDate: null,
      notes: '',
    })
    applicationService.getApplications.mockImplementation(async (params = {}) => ({
      applications: params.search ? [] : [...records],
      pagination: {
        page: params.page ?? 1,
        limit: 10,
        total: params.search ? 0 : records.length,
        totalPages: params.search ? 0 : 1,
      },
    }))

    renderApp('/applications')
    await screen.findByText('Northstar Labs')
    await user.type(
      screen.getByRole('searchbox', { name: 'Search company or role' }),
      'Missing company',
    )

    expect(await screen.findByText('No matching applications')).toBeInTheDocument()
    expect(screen.getByText('Try another search or clear the status filter.')).toBeInTheDocument()
  })

  it('applies search, status filters, sorting, and server pagination', async () => {
    const user = userEvent.setup()
    authService.getCurrentUser.mockResolvedValue(userProfile)
    applicationService.getApplications.mockImplementation(async (params = {}) => ({
      applications: [
        {
          id: 'application-1',
          companyName: 'Northstar Labs',
          jobRole: 'Engineer',
          status: 'Interview',
          applicationDate: '2025-03-01T00:00:00.000Z',
          interviewDate: null,
          notes: '',
        },
      ],
      pagination: {
        page: params.page ?? 1,
        limit: 10,
        total: 12,
        totalPages: 2,
      },
    }))
    renderApp('/applications')
    await screen.findByText('Northstar Labs')

    await user.type(screen.getByRole('searchbox', { name: 'Search company or role' }), 'Northstar')
    await waitFor(() => {
      expect(applicationService.getApplications).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'Northstar' }),
        'user-1',
      )
    })

    await user.selectOptions(screen.getByLabelText('Filter by status'), 'Interview')
    await waitFor(() => {
      expect(applicationService.getApplications).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'Northstar', status: 'Interview' }),
        'user-1',
      )
    })

    await user.click(screen.getByRole('button', { name: 'Sort by Company' }))
    await waitFor(() => {
      expect(applicationService.getApplications).toHaveBeenLastCalledWith(
        expect.objectContaining({ sortBy: 'companyName', sortOrder: 'asc' }),
        'user-1',
      )
    })

    await user.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => {
      expect(applicationService.getApplications).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2, status: 'Interview' }),
        'user-1',
      )
    })
  })

  it('renders dashboard statistics and upcoming interviews from the API service', async () => {
    authService.getCurrentUser.mockResolvedValue(userProfile)
    dashboardService.getDashboardData.mockResolvedValue({
      stats: {
        totalApplications: 3,
        statusCounts: {
          Applied: 1,
          Assessment: 0,
          Interview: 1,
          Selected: 1,
          Rejected: 0,
        },
        upcomingInterviews: 1,
      },
      recentApplications: [
        {
          id: 'application-2',
          companyName: 'Northstar Labs',
          jobRole: 'Designer',
          status: 'Interview',
          applicationDate: '2025-02-02T00:00:00.000Z',
          interviewDate: '2025-02-05T00:00:00.000Z',
          notes: '',
        },
      ],
      interviewApplications: [
        {
          id: 'application-3',
          companyName: 'Future Company',
          jobRole: 'Researcher',
          status: 'Interview',
          interviewDate: new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString(),
        },
      ],
    })
    renderApp('/dashboard')

    const totalCard = await screen.findByText('Total applications')
    expect(within(totalCard.closest('.stat-card')).getByText('3')).toBeInTheDocument()
    expect(screen.getByText('Northstar Labs')).toBeInTheDocument()
    expect(screen.getByText('Future Company')).toBeInTheDocument()
    expect(screen.getByText('1 upcoming')).toBeInTheDocument()
    expect(dashboardService.getDashboardData).toHaveBeenCalled()
  })
})
