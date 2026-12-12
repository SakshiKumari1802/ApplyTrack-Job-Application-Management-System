import { useEffect, useState } from 'react'
import { Plus, Search, SlidersHorizontal } from 'lucide-react'
import { ApplicationDetailsDialog } from '../components/applications/ApplicationDetailsDialog.jsx'
import { ApplicationDialog } from '../components/applications/ApplicationDialog.jsx'
import { ApplicationTable } from '../components/applications/ApplicationTable.jsx'
import { DeleteApplicationDialog } from '../components/applications/DeleteApplicationDialog.jsx'
import { InlineError } from '../components/ui/InlineError.jsx'
import { LoadingState } from '../components/ui/LoadingState.jsx'
import { PageHeading } from '../components/ui/PageHeading.jsx'
import { APPLICATION_STATUSES } from '../constants/applicationStatus.js'
import { useAuth } from '../hooks/useAuth.js'
import { useToast } from '../hooks/useToast.js'
import { useDebouncedValue } from '../hooks/useDebouncedValue.js'
import {
  createApplication,
  deleteApplication,
  getApplications,
  invalidateApplicationListRequests,
  updateApplication,
} from '../services/applicationService.js'
import { invalidateDashboardData } from '../services/dashboardService.js'
import { getApiErrorMessage } from '../utils/apiError.js'

const PAGE_SIZE = 10

function ApplicationsPage() {
  const [applications, setApplications] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  })
  const [searchInput, setSearchInput] = useState('')
  const debouncedSearch = useDebouncedValue(searchInput)
  const [status, setStatus] = useState('')
  const [sortBy, setSortBy] = useState('createdAt')
  const [sortOrder, setSortOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dialogApplication, setDialogApplication] = useState(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [detailsApplication, setDetailsApplication] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const { user } = useAuth()
  const { notify } = useToast()

  useEffect(() => {
    let active = true

    if (debouncedSearch !== searchInput) {
      return () => {
        active = false
      }
    }

    const params = {
      page,
      limit: PAGE_SIZE,
      sortBy,
      sortOrder,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(status ? { status } : {}),
    }

    getApplications(params, user?.id ?? '')
      .then((result) => {
        if (!active) {
          return
        }

        setApplications(result.applications)
        setPagination(result.pagination)

        if (result.pagination.totalPages === 0 && page > 1) {
          setPage(1)
        } else if (page > result.pagination.totalPages) {
          setPage(result.pagination.totalPages)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiErrorMessage(requestError, 'Could not load applications.'))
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
  }, [
    debouncedSearch,
    page,
    refreshKey,
    searchInput,
    sortBy,
    sortOrder,
    status,
    user?.id,
  ])

  const reloadApplications = () => {
    setError('')
    setLoading(true)
    setRefreshKey((key) => key + 1)
  }

  const startCreate = () => {
    setDialogApplication(null)
    setDialogOpen(true)
  }

  const saveApplication = async (data) => {
    if (dialogApplication) {
      await updateApplication(dialogApplication.id, data)
      notify('Application updated.')
    } else {
      await createApplication(data)
      notify('Application added to your pipeline.')
    }

    invalidateApplicationListRequests(user.id)
    invalidateDashboardData(user.id)
    setDialogOpen(false)
    reloadApplications()
  }

  const confirmDelete = async () => {
    await deleteApplication(deleteTarget.id)
    notify('Application deleted.')
    invalidateApplicationListRequests(user.id)
    invalidateDashboardData(user.id)
    setDeleteTarget(null)
    reloadApplications()
  }

  const changeSort = (field) => {
    setError('')
    setLoading(true)
    if (sortBy === field) {
      setSortOrder((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(field)
      setSortOrder('asc')
    }
    setPage(1)
  }

  const hasFilters = Boolean(searchInput.trim() || status)

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="YOUR PIPELINE"
        title="Applications"
        description="Every opportunity, conversation, and next step in one place."
        action={
          <button type="button" className="button button--primary" onClick={startCreate}>
            <Plus size={18} aria-hidden="true" />
            Add application
          </button>
        }
      />

      <section className="panel applications-panel">
        <div className="applications-toolbar">
          <label className="search-field">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Search company or role</span>
            <input
              type="search"
              value={searchInput}
              onChange={(event) => {
                setError('')
                setLoading(true)
                setSearchInput(event.target.value)
                setPage(1)
              }}
              placeholder="Search company or role…"
            />
          </label>
          <label className="filter-field">
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span className="sr-only">Filter by status</span>
            <select
              value={status}
              onChange={(event) => {
                setError('')
                setLoading(true)
                setStatus(event.target.value)
                setPage(1)
              }}
            >
              <option value="">All statuses</option>
              {APPLICATION_STATUSES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <span className="applications-total">
            {pagination.total} {pagination.total === 1 ? 'application' : 'applications'}
          </span>
        </div>

        {error && <InlineError message={error} onRetry={reloadApplications} />}
        {loading ? (
          <LoadingState label="Loading applications…" />
        ) : (
          <ApplicationTable
            applications={applications}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={changeSort}
            onView={setDetailsApplication}
            onEdit={(application) => {
              setDialogApplication(application)
              setDialogOpen(true)
            }}
            onDelete={setDeleteTarget}
            emptyTitle={hasFilters ? 'No matching applications' : 'Your pipeline is ready'}
            emptyDescription={
              hasFilters
                ? 'Try another search or clear the status filter.'
                : 'Add your first application to keep every opportunity organized.'
            }
          />
        )}

        {pagination.totalPages > 0 && !loading && (
          <div className="pagination">
            <span>
              Page <strong>{pagination.page}</strong> of{' '}
              <strong>{pagination.totalPages}</strong>
            </span>
            <div className="pagination__actions">
              <button
                type="button"
                className="button button--secondary button--small"
                disabled={page <= 1}
                onClick={() => {
                  setLoading(true)
                  setPage((current) => current - 1)
                }}
              >
                Previous
              </button>
              <button
                type="button"
                className="button button--secondary button--small"
                disabled={page >= pagination.totalPages}
                onClick={() => {
                  setLoading(true)
                  setPage((current) => current + 1)
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {dialogOpen && (
        <ApplicationDialog
          key={dialogApplication?.id ?? 'new'}
          application={dialogApplication}
          onClose={() => setDialogOpen(false)}
          onSave={saveApplication}
        />
      )}
      {detailsApplication && (
        <ApplicationDetailsDialog
          application={detailsApplication}
          onClose={() => setDetailsApplication(null)}
        />
      )}
      {deleteTarget && (
        <DeleteApplicationDialog
          application={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  )
}

export default ApplicationsPage
