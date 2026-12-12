export const StatusBadge = ({ status }) => (
  <span className={`status-badge status-badge--${status.toLowerCase()}`}>
    <span className="status-badge__dot" aria-hidden="true" />
    {status}
  </span>
)
