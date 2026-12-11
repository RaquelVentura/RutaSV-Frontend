import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'

const placeholderImage =
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=70'

function ExperienceCard({
  slug,
  image,
  location,
  rating = 0,
  title,
  details,
  price,
  spots,
  isFavorite = false,
  onToggleFavorite,
  badge,
}) {
  const { t } = useTranslation()
  const imageSrc = resolveMediaUrl(image) || placeholderImage
  const numericRating = Number(rating ?? 0)
  const numericPrice = Number(price ?? 0)

  function handleFavoriteClick(event) {
    event.preventDefault()
    event.stopPropagation()
    onToggleFavorite?.()
  }

  return (
    <Link
      to={`/experiencias/${slug}`}
      className="group relative block overflow-hidden rounded-2xl border border-mist bg-surface transition hover:shadow-md"
    >
      <div className="relative">
        <img
          src={imageSrc}
          alt={title || ''}
          loading="lazy"
          className="aspect-[2/1] w-full object-cover transition group-hover:scale-[1.02]"
        />
        {location && (
          <span className="absolute left-3 top-3 max-w-[60%] truncate rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm">
            {location}
          </span>
        )}
        {badge && (
          <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded-full bg-brand px-3 py-1 text-xs font-bold text-white shadow-sm">
            {badge}
          </span>
        )}
        {typeof onToggleFavorite === 'function' && (
          <button
            type="button"
            onClick={handleFavoriteClick}
            aria-label={isFavorite ? t('card.removeFavorite') : t('card.addFavorite')}
            aria-pressed={isFavorite}
            className={`absolute right-3 top-3 grid size-9 place-items-center rounded-full shadow-sm backdrop-blur transition ${
              isFavorite
                ? 'bg-danger text-white'
                : 'bg-white/90 text-ink hover:bg-white hover:text-danger'
            }`}
          >
            {isFavorite ? '♥' : '♡'}
          </button>
        )}
      </div>

      <div className="p-5">
        <div className="flex items-center text-xs text-muted">
          <span className="shrink-0 font-semibold text-ink">
            <span className="text-accent-dark">★</span> {numericRating > 0 ? numericRating.toFixed(1) : t('card.new')}
          </span>
        </div>
        <h3 className="mt-3 line-clamp-1 text-lg font-bold text-ink">{title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{details}</p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <p className="text-sm text-muted">
            <span className="text-base font-bold text-ink">${numericPrice.toFixed(2)} USD</span> / {t('card.perPerson')}
          </p>
          {spots !== undefined && spots !== null && (
            <span className="rounded-full bg-info-soft px-3 py-1 text-xs font-medium text-muted">
              {typeof spots === 'number' ? t('card.upTo', { count: spots }) : spots}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

export default ExperienceCard
