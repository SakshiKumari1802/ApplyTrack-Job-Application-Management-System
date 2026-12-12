import { useState } from 'react'
import { getApiErrorMessage } from '../../utils/apiError.js'
import { Dialog } from '../ui/Dialog.jsx'

export const DeleteApplicationDialog = ({ application, onClose, onConfirm }) => {
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const confirm = async () => {
    setDeleting(true)
    setError('')
    try {
      await onConfirm()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not delete this application.'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Dialog
      title="Delete application?"
      description={`${application.companyName} · ${application.jobRole}`}
      onClose={onClose}
      size="small"
    >
      <div className="confirm-dialog">
        {error && <div className="form-alert" role="alert">{error}</div>}
        <p>This application will be permanently removed from your workspace.</p>
        <div className="dialog__actions">
          <button
            type="button"
            className="button button--secondary"
            onClick={onClose}
            disabled={deleting}
          >
            Keep application
          </button>
          <button
            type="button"
            className="button button--danger"
            onClick={confirm}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
