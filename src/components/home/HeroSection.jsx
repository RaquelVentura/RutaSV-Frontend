import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import heroImage from '../../assets/home/hero.jpg'
import { getPublicExperiences } from '../../lib/catalogApi.js'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'
import Container from '../ui/Container.jsx'
import Icon from '../ui/Icon.jsx'

const autoplayMs = 5500
const imageClass =
  'absolute inset-y-0 right-0 h-full w-full object-cover [mask-image:linear-gradient(to_right,transparent,black_22%)] md:w-[62%]'
const arrowClass =
  'flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white'

// Portada del inicio: las 5 experiencias mejor calificadas van rotando detrás del titular.
// Si el catálogo no responde o aún no hay fotos, queda la imagen fija.
function HeroSection() {
  const [slides, setSlides] = useState([])
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    let cancelled = false
    getPublicExperiences({ pageNumber: 1, pageSize: 5, sortBy: 'rating' })
      .then((response) => {
        if (!cancelled) {
          setSlides((response?.data ?? []).filter((experience) => experience.coverImageUrl).slice(0, 5))
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const total = slides.length
  const current = slides[index]

  useEffect(() => {
    if (paused || total < 2) return undefined
    const timer = setInterval(() => setIndex((value) => (value + 1) % total), autoplayMs)
    return () => clearInterval(timer)
  }, [paused, total, index])

  const go = (next) => setIndex((next + total) % total)
  const place = current
    ? [current.municipalityName, current.departmentName].filter(Boolean).join(' · ')
    : 'El Tunco · La Libertad · El Salvador'

  return (
    <Container className="">
      <section
        aria-roledescription={total > 0 ? 'carrusel' : undefined}
        aria-label={total > 0 ? 'Experiencias mejor calificadas' : undefined}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="relative overflow-hidden bg-ink text-white py-6"
      >
        {total === 0 ? (
          <img src={heroImage} alt="" className={imageClass} />
        ) : (
          slides.map((slide, i) => (
            <img
              key={slide.id}
              src={resolveMediaUrl(slide.coverImageUrl)}
              alt=""
              className={`${imageClass} transition-opacity duration-700 ${i === index ? 'opacity-100' : 'opacity-0'}`}
            />
          ))
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-ink/60 to-transparent" />

        <div className="relative px-6 pt-16 sm:px-12 sm:py-6">
          <p className="text-xs font-bold uppercase tracking-wide text-white/90">
            Hecho de olas, café y buenas historias
          </p>
          <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-tight sm:text-6xl">
            El Salvador se vive, no solo se visita.
          </h1>
          <p className="mt-5 max-w-md text-lg text-white/90">
            Encuentra experiencias auténticas, conoce a guías locales y vuelve con algo más que
            fotografías.
          </p>
          <p className="mt-5 flex items-center gap-2 text-sm text-white/90">
            <Icon name="pin" className="h-4 w-4" />
            {place}
          </p>

          {current && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <Link
                to={`/experiencias/${current.slug}`}
                className="max-w-full truncate rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-ink hover:bg-white"
              >
                {current.averageRating > 0 && `★ ${Number(current.averageRating).toFixed(1)} · `}
                {current.title}
              </Link>

              {total > 1 && (
                <div className="flex items-center gap-1 rounded-full bg-ink/60 px-2 py-1">
                  <button type="button" onClick={() => go(index - 1)} aria-label="Experiencia anterior" className={arrowClass}>
                    <span aria-hidden="true">‹</span>
                  </button>
                  {slides.map((slide, i) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => go(i)}
                      aria-label={`Ver experiencia ${i + 1} de ${total}`}
                      aria-current={i === index}
                      className={`h-2 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        i === index ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                      }`}
                    />
                  ))}
                  <button type="button" onClick={() => go(index + 1)} aria-label="Experiencia siguiente" className={arrowClass}>
                    <span aria-hidden="true">›</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </Container>
  )
}

export default HeroSection
