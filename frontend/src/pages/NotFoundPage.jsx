import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="page-container py-24 text-center">
      <p className="eyebrow">404 · page not found</p>
      <h1 className="mt-4 font-display text-6xl font-extrabold tracking-tight sm:text-8xl">Well, this is awkward.</h1>
      <p className="mx-auto mt-5 max-w-xl text-xl leading-8 text-muted">The page you’re looking for has wandered off.</p>
      <Link to="/" className="button-dark mt-8">Back to home <span>→</span></Link>
    </section>
  )
}
