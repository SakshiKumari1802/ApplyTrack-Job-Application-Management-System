export const PageHeading = ({ eyebrow, title, description, action }) => (
  <div className="page-heading">
    <div>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
    {action && <div className="page-heading__action">{action}</div>}
  </div>
)
