import { ArrowDown, ArrowUp, ArrowUpDown, Eye, Pencil, Trash2 } from 'lucide-react'
import { EmptyState } from '../ui/EmptyState.jsx'
import { StatusBadge } from '../ui/StatusBadge.jsx'
import { formatDate } from '../../utils/dates.js'

const columns = [
  { field: 'companyName', label: 'Company' },
  { field: 'jobRole', label: 'Role' },
  { field: 'status', label: 'Status' },
  { field: 'applicationDate', label: 'Applied' },
]

const SortButton = ({ column, sortBy, sortOrder, onSort }) => {
  const Icon =
    sortBy !== column.field
      ? ArrowUpDown
      : sortOrder === 'asc'
        ? ArrowUp
        : ArrowDown

  return (
    <button
      type="button"
      className="table-sort"
      onClick={() => onSort(column.field)}
      aria-label={`Sort by ${column.label}`}
    >
      {column.label}
      <Icon size={14} aria-hidden="true" />
    </button>
  )
}

export const ApplicationTable = ({
  applications,
  compact = false,
  emptyTitle,
  emptyDescription,
  sortBy,
  sortOrder,
  onSort,
  onView,
  onEdit,
  onDelete,
}) => {
  if (!applications.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
      />
    )
  }

  const visibleColumns = compact
    ? columns.filter((column) => column.field !== 'applicationDate')
    : columns

  return (
    <div className="table-scroll">
      <table className={`application-table${compact ? ' application-table--compact' : ''}`}>
        <thead>
          <tr>
            {visibleColumns.map((column) => (
              <th key={column.field} scope="col">
                {onSort ? (
                  <SortButton
                    column={column}
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSort={onSort}
                  />
                ) : (
                  column.label
                )}
              </th>
            ))}
            {!compact && <th scope="col">Interview</th>}
            {!compact && <th scope="col">Notes</th>}
            {!compact && (onView || onEdit || onDelete) && (
              <th scope="col" className="application-table__actions-heading">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {applications.map((application) => (
            <tr key={application.id}>
              <td>
                <span className="table-company">{application.companyName}</span>
              </td>
              <td>{application.jobRole}</td>
              <td>
                <StatusBadge status={application.status} />
              </td>
              {!compact && <td>{formatDate(application.applicationDate)}</td>}
              {!compact && (
                <td>{formatDate(application.interviewDate)}</td>
              )}
              {!compact && (
                <td className="table-notes" title={application.notes}>
                  {application.notes || '—'}
                </td>
              )}
              {!compact && (onView || onEdit || onDelete) && (
                <td>
                  <div className="table-actions">
                    {onView && (
                      <button
                        type="button"
                        className="icon-button icon-button--small"
                        aria-label={`View ${application.companyName} application`}
                        onClick={() => onView(application)}
                      >
                        <Eye size={16} aria-hidden="true" />
                      </button>
                    )}
                    {onEdit && (
                      <button
                        type="button"
                        className="icon-button icon-button--small"
                        aria-label={`Edit ${application.companyName} application`}
                        onClick={() => onEdit(application)}
                      >
                        <Pencil size={16} aria-hidden="true" />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        className="icon-button icon-button--small icon-button--danger"
                        aria-label={`Delete ${application.companyName} application`}
                        onClick={() => onDelete(application)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
