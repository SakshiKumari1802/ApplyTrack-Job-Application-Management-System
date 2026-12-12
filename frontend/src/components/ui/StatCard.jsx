export const StatCard = ({ label, value, detail, Icon, tone }) => (
  <article className={`stat-card stat-card--${tone}`}>
    <div className="stat-card__top">
      <span>{label}</span>
      <div className="stat-card__icon">
        <Icon size={19} aria-hidden="true" />
      </div>
    </div>
    <strong className="stat-card__value">{value}</strong>
    <span className="stat-card__detail">{detail}</span>
  </article>
)
