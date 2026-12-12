import { Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

export const AuthLayout = ({ title, subtitle, children, footer }) => (
  <main className="auth-page">
    <div className="auth-orb auth-orb--one" aria-hidden="true" />
    <div className="auth-orb auth-orb--two" aria-hidden="true" />
    <section className="auth-card">
      <Link to="/login" className="auth-brand" aria-label="ApplyTrack home">
        <span className="auth-brand__mark">
          <Sparkles size={20} aria-hidden="true" />
        </span>
        <span>ApplyTrack</span>
      </Link>
      <div className="auth-card__heading">
        <span className="eyebrow">YOUR CAREER, IN MOTION</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {children}
      <div className="auth-card__footer">{footer}</div>
      <p className="auth-privacy">
        Your job search is personal. Your information stays yours.
      </p>
    </section>
    <p className="auth-caption">A little more clarity for every next step.</p>
  </main>
)
