export const LoadingState = ({ label = 'Loading…', fullPage = false }) => (
  <div
    className={`loading-state${fullPage ? ' loading-state--full-page' : ''}`}
    role="status"
    aria-live="polite"
  >
    <span className="loading-spinner" aria-hidden="true" />
    <span>{label}</span>
  </div>
)
