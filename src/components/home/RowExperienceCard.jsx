import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { formatDuration } from '../../lib/formatters.js'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'

const placeholderImage =
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=70'

function FavoriteButton({ isFavorite, onToggle }) {
  const { t } = useTranslation()
  if (typeof onToggle !== 'function') return null

  function handleClick(event) {
    event.preventDefault()
    event.stopPropagation()
    onToggle()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isFavorite ? t('card.removeFavorite') : t('card.addFavorite')}
      aria-pressed={isFavorite}
      className={`absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full text-sm shadow-sm transition ${
        isFavorite ? 'bg-danger text-white' : 'bg-white/90 text-ink hover:bg-white hover:text-danger'
      }`}
    >
      {isFavorite ? '♥' : '♡'}
    </button>
  )
}

// Tarjetas ligeras para las filas del inicio: solo lo necesario para decidir.
// variant="photo": foto protagonista con nombre, calificación, lugar y precio.
// variant="poster": foto horizontal con categoría, nombre y precio · duración.
function RowExperienceCard({ experience: exp, variant = 'photo', badge, isFavorite = false, onToggleFavorite }) {
  const { t } = useTranslation()
  const imageSrc = resolveMediaUrl(exp.coverImageUrl) || placeholderImage
  const price = `$${Number(exp.price ?? 0).toFixed(2)}`
  const duration = formatDuration(exp.durationMinutes)
  const rating = Number(exp.averageRating ?? 0)
  const place = exp.municipalityName || exp.departmentName
  const category = exp.categories?.[0]?.name

  if (variant === 'poster') {
    return (
      <Link to={`/experiencias/${exp.slug}`} className="group block">
        <div className="relative overflow-hidden rounded-xl">
          <img
            src={imageSrc}
            alt={exp.title || ''}
            loading="lazy"
            className="aspect-video w-full object-cover transition duration-300 group-hover:scale-[1.04]"
          />
          {category && (
            <span className="absolute left-2.5 top-2.5 max-w-[60%] truncate rounded-md bg-brand px-2 py-0.5 text-[11px] font-semibold text-white">
              {category}
            </span>
          )}
          {badge && (
            <span className="absolute bottom-2.5 left-2.5 max-w-[85%] truncate rounded-md bg-ink/85 px-2 py-0.5 text-xs font-semibold text-white">
              {badge}
            </span>
          )}
          <FavoriteButton isFavorite={isFavorite} onToggle={onToggleFavorite} />
        </div>
        <h3 className="mt-2.5 line-clamp-2 text-[15px] font-semibold leading-snug text-ink group-hover:text-brand">
          {exp.title}
        </h3>
        <p className="mt-0.5 text-sm font-medium text-brand">
          {price} · {duration}
        </p>
      </Link>
    )
  }

  return (
    <Link to={`/experiencias/${exp.slug}`} className="group block">
      <div className="relative overflow-hidden rounded-2xl">
        <img
          src={imageSrc}
          alt={exp.title || ''}
          loading="lazy"
          className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.04]"
        />
        {badge && (
          <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-ink shadow-sm">
            {badge}
          </span>
        )}
        <FavoriteButton isFavorite={isFavorite} onToggle={onToggleFavorite} />
      </div>
      <div className="mt-2.5 flex items-start justify-between gap-3">
        <h3 className="line-clamp-1 text-[15px] font-semibold text-ink group-hover:text-brand">{exp.title}</h3>
        <span className="shrink-0 text-sm text-ink">
          <span className="text-accent-dark">★</span> {rating > 0 ? rating.toFixed(1) : t('card.new')}
        </span>
      </div>
      <p className="mt-0.5 truncate text-sm text-muted">
        {[place, duration].filter(Boolean).join(' · ')}
      </p>
      <p className="mt-1 text-sm text-muted">
        <span className="font-semibold text-ink">{price}</span> {t('card.perPerson')}
      </p>
    </Link>
  )
}

export default RowExperienceCard
