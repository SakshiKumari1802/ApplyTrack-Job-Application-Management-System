import { AlertCircle } from 'lucide-react'

export const InlineError = ({ message, onRetry }) => (
  <div className="inline-error" role="alert">
    <AlertCircle size={19} aria-hidden="true" />
    <span>{message}</span>
    {onRetry && (
      <button type="button" className="button button--text" onClick={onRetry}>
        Try again
      </button>
    )}
  </div>
)
