import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import ExperienceCard from '../cards/ExperienceCard.jsx'
import { formatDuration } from '../../lib/formatters.js'

function Arrow({ direction, disabled, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid h-10 w-10 place-items-center rounded-full border border-mist bg-surface text-xl text-ink shadow-sm transition hover:border-brand hover:text-brand disabled:pointer-events-none disabled:opacity-30"
    >
      {direction === 'previous' ? '‹' : '›'}
    </button>
  )
}

// Fila horizontal de experiencias (desliza con el dedo, la rueda o las flechas).
// «Ver más» lleva al catálogo con el mismo orden o filtro de la fila.
// badges: texto destacado por id de experiencia (fecha, cupos, distancia…).
// children: contenido en lugar de las tarjetas (por ejemplo, pedir la ubicación).
function ExperienceRow({
  eyebrow,
  title,
  text,
  experiences = [],
  badges = {},
  seeAllTo,
  favoriteIds = [],
  onToggleFavorite,
  children,
}) {
  const { t } = useTranslation()
  const headingId = useId()
  const trackRef = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: true })

  function updateEdges() {
    const track = trackRef.current
    if (!track) return
    setEdges({
      start: track.scrollLeft <= 4,
      end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 4,
    })
  }

  useEffect(() => {
    updateEdges()
    window.addEventListener('resize', updateEdges)
    return () => window.removeEventListener('resize', updateEdges)
  }, [experiences.length])

  function scrollByPage(direction) {
    const track = trackRef.current
    if (!track) return
    track.scrollBy({ left: direction * track.clientWidth * 0.9, behavior: 'smooth' })
  }

  return (
    <section aria-labelledby={headingId} className="w-full px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {eyebrow && <p className="text-xs font-bold uppercase tracking-wide text-brand">{eyebrow}</p>}
          <h2 id={headingId} className="mt-1 text-2xl font-bold text-ink sm:text-3xl">
            {title}
          </h2>
          {text && <p className="mt-2 text-sm text-muted">{text}</p>}
        </div>
        <div className="flex items-center gap-3">
          {seeAllTo && (
            <Link to={seeAllTo} className="text-sm font-semibold text-brand hover:underline">
              {t('home.rows.seeMore')}
            </Link>
          )}
          {/* Las flechas solo aparecen si hay más tarjetas de las que caben. */}
          <div className={`hidden gap-2 ${edges.start && edges.end ? '' : 'md:flex'}`}>
            <Arrow direction="previous" disabled={edges.start} onClick={() => scrollByPage(-1)} label={t('home.rows.previous', { title })} />
            <Arrow direction="next" disabled={edges.end} onClick={() => scrollByPage(1)} label={t('home.rows.next', { title })} />
          </div>
        </div>
      </div>

      {children ?? (
      <ul
        ref={trackRef}
        onScroll={updateEdges}
        className="-mx-1 mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-1 pb-3 [scrollbar-width:thin]"
      >
        {experiences.map((exp) => (
          <li key={exp.id} className="w-72 shrink-0 snap-start sm:w-80">
            <ExperienceCard
              slug={exp.slug}
              image={exp.coverImageUrl}
              location={`${exp.municipalityName || ''}${exp.departmentName ? `, ${exp.departmentName}` : ''}`}
              rating={exp.averageRating}
              title={exp.title}
              details={`${formatDuration(exp.durationMinutes)} · ${exp.shortDescription}`}
              price={exp.price}
              spots={exp.hasLimitedCapacity ? exp.maxPeople : t('card.open')}
              isFavorite={favoriteIds.includes(exp.id)}
              onToggleFavorite={onToggleFavorite ? () => onToggleFavorite(exp.id) : undefined}
              badge={badges[exp.id]}
            />
          </li>
        ))}
      </ul>
      )}
    </section>
  )
}

export default ExperienceRow
