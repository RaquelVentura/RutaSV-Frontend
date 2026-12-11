import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

function TestimonialCard({ quote, author, trip, rating = 5, to }) {
  const { t } = useTranslation()
  const stars = Math.max(1, Math.min(5, Math.round(Number(rating) || 0)))

  return (
    <figure className="rounded-2xl bg-canvas p-6">
      <p aria-label={t('home.testimonials.stars', { count: stars })} className="tracking-widest text-brand">
        {'★'.repeat(stars)}
        <span className="text-mist">{'★'.repeat(5 - stars)}</span>
      </p>
      <blockquote className="mt-4 text-ink">“{quote}”</blockquote>
      <figcaption className="mt-5">
        <p className="text-sm font-bold text-ink">{author}</p>
        <p className="text-xs text-muted">
          {to ? (
            <Link to={to} className="hover:text-brand hover:underline">
              {trip}
            </Link>
          ) : (
            trip
          )}{' '}
          · {t('home.testimonials.verified')}
        </p>
      </figcaption>
    </figure>
  )
}

export default TestimonialCard
