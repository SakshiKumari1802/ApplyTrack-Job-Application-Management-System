import { Dialog } from '../ui/Dialog.jsx'
import { StatusBadge } from '../ui/StatusBadge.jsx'
import { formatDate } from '../../utils/dates.js'

export const ApplicationDetailsDialog = ({ application, onClose }) => (
  <Dialog
    title="Application details"
    description={`${application.companyName} · ${application.jobRole}`}
    onClose={onClose}
  >
    <dl className="application-details">
      <div>
        <dt>Company</dt>
        <dd>{application.companyName}</dd>
      </div>
      <div>
        <dt>Role</dt>
        <dd>{application.jobRole}</dd>
      </div>
      <div>
        <dt>Status</dt>
        <dd><StatusBadge status={application.status} /></dd>
      </div>
      <div>
        <dt>Application date</dt>
        <dd>{formatDate(application.applicationDate)}</dd>
      </div>
      <div>
        <dt>Interview date</dt>
        <dd>{formatDate(application.interviewDate)}</dd>
      </div>
      <div className="application-details__notes">
        <dt>Notes</dt>
        <dd>{application.notes || 'No notes added.'}</dd>
      </div>
    </dl>
    <div className="dialog__actions">
      <button type="button" className="button button--secondary" onClick={onClose}>
        Close
      </button>
    </div>
  </Dialog>
)
