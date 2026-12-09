import { useTranslation } from 'react-i18next'

function TestimonialCard({ quote, author, trip }) {
  const { t } = useTranslation()

  return (
    <figure className="rounded-2xl bg-canvas p-6">
      <p aria-label={t('home.testimonials.stars')} className="tracking-widest text-brand">
        ★★★★★
      </p>
      <blockquote className="mt-4 text-ink">“{quote}”</blockquote>
      <figcaption className="mt-5">
        <p className="text-sm font-bold text-ink">{author}</p>
        <p className="text-xs text-muted">
          {trip} · {t('home.testimonials.verified')}
        </p>
      </figcaption>
    </figure>
  )
}

export default TestimonialCard
