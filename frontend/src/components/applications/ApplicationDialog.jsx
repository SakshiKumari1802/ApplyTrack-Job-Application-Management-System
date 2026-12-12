import { useState } from 'react'
import { APPLICATION_STATUSES } from '../../constants/applicationStatus.js'
import { getApiErrorMessage } from '../../utils/apiError.js'
import { toDateInputValue } from '../../utils/dates.js'
import { Dialog } from '../ui/Dialog.jsx'

const today = () => {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${date.getFullYear()}-${month}-${day}`
}

const getInitialValues = (application) => ({
  companyName: application?.companyName ?? '',
  jobRole: application?.jobRole ?? '',
  status: application?.status ?? 'Applied',
  applicationDate: toDateInputValue(application?.applicationDate) || today(),
  interviewDate: toDateInputValue(application?.interviewDate),
  notes: application?.notes ?? '',
})

export const ApplicationDialog = ({ application, onClose, onSave }) => {
  const [values, setValues] = useState(() => getInitialValues(application))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const isEditing = Boolean(application)

  const updateField = (event) => {
    setValues((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    if (!values.companyName.trim() || !values.jobRole.trim()) {
      setError('Company and role are required.')
      return
    }
    if (!values.applicationDate) {
      setError('Please choose an application date.')
      return
    }
    if (values.notes.length > 5000) {
      setError('Notes must be 5000 characters or fewer.')
      return
    }

    setSaving(true)
    try {
      await onSave({
        companyName: values.companyName.trim(),
        jobRole: values.jobRole.trim(),
        status: values.status,
        applicationDate: values.applicationDate,
        interviewDate: values.interviewDate || null,
        notes: values.notes.trim(),
      })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not save this application.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      title={isEditing ? 'Edit application' : 'Add an application'}
      description="Keep the important details and next step together."
      onClose={onClose}
      size="large"
    >
      <form className="application-form" onSubmit={submit} noValidate>
        {error && (
          <div className="form-alert" role="alert">
            {error}
          </div>
        )}
        <div className="form-grid">
          <label className="field">
            <span>Company name <span aria-hidden="true">*</span></span>
            <input
              autoFocus
              name="companyName"
              maxLength={120}
              required
              value={values.companyName}
              onChange={updateField}
              placeholder="e.g. Northstar Labs"
            />
          </label>
          <label className="field">
            <span>Job role <span aria-hidden="true">*</span></span>
            <input
              name="jobRole"
              maxLength={120}
              required
              value={values.jobRole}
              onChange={updateField}
              placeholder="e.g. Product Designer"
            />
          </label>
          <label className="field">
            <span>Status</span>
            <select name="status" value={values.status} onChange={updateField}>
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Application date <span aria-hidden="true">*</span></span>
            <input
              type="date"
              name="applicationDate"
              required
              value={values.applicationDate}
              onChange={updateField}
            />
          </label>
          <label className="field">
            <span>Interview date</span>
            <input
              type="date"
              name="interviewDate"
              value={values.interviewDate}
              onChange={updateField}
            />
            <small>Leave blank if an interview has not been scheduled.</small>
          </label>
          <label className="field field--wide">
            <span>Notes</span>
            <textarea
              name="notes"
              rows={4}
              maxLength={5000}
              value={values.notes}
              onChange={updateField}
              placeholder="Recruiter details, follow-up reminders, or interview prep…"
            />
            <small className="field__counter" aria-hidden="true">
              {values.notes.length}/5000
            </small>
          </label>
        </div>
        <div className="dialog__actions">
          <button
            type="button"
            className="button button--secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className="button button--primary" disabled={saving}>
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add application'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
