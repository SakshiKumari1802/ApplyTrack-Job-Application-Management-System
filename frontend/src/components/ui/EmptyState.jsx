import { Inbox } from 'lucide-react'

export const EmptyState = ({
  title = 'Nothing here yet',
  description = 'Your updates will appear here.',
  action,
}) => (
  <div className="empty-state">
    <div className="empty-state__icon">
      <Inbox size={22} aria-hidden="true" />
    </div>
    <strong>{title}</strong>
    <p>{description}</p>
    {action}
  </div>
)
