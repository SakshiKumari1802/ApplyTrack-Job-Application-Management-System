import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <main className="not-found-page">
      <span className="eyebrow">404 · PAGE NOT FOUND</span>
      <h1>This page took a different turn.</h1>
      <p>The link may be outdated, or the page may have moved.</p>
      <Link to="/dashboard" className="button button--primary">
        Back to ApplyTrack
      </Link>
    </main>
  )
}

export default NotFoundPage
