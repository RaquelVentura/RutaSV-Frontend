import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import PageMessage from '../../components/ui/PageMessage.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExperienceCard from '../../components/cards/ExperienceCard.jsx'
import LeafletMap from '../../components/map/LeafletMap.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { extractApiError, getCompanyProfile } from '../../lib/catalogApi.js'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'
import { formatDuration } from '../../lib/formatters.js'

const outlineButton =
  'rounded-xl border border-mist bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-brand'
const primaryButton =
  'rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand'
const cardClass = 'rounded-2xl border border-mist bg-surface p-6'

function CompanyProfile() {
  const { slug } = useParams()
  const { hash } = useLocation()
  const { user } = useAuth()
  const [shareNotice, setShareNotice] = useState('')
  const [company, setCompany] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setErrorMessage('')
      try {
        const data = await getCompanyProfile(slug)
        if (!cancelled) setCompany(data)
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(extractApiError(error, 'No se encontró el perfil de esta empresa.').message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [slug])

  // Al llegar con #experiencias (por ejemplo desde el panel del admin) baja a esa sección.
  useEffect(() => {
    if (hash && !loading) document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [hash, loading, slug])

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setShareNotice('Enlace copiado')
    } catch {
      setShareNotice('No se pudo copiar el enlace')
    }
  }

  if (loading) {
    return (
      <div className="w-full space-y-6 px-6 py-10">
        <div className="h-36 animate-pulse rounded-2xl bg-surface" />
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-2xl bg-surface" />
          ))}
        </div>
      </div>
    )
  }

  if (!company) {
    return (
      <PageMessage
        title="Empresa no encontrada"
        description={errorMessage}
        action={{ to: '/experiencias', label: 'Explorar experiencias' }}
      />
    )
  }

  const experiences = company.experiences ?? []
  const rated = experiences.filter((exp) => Number(exp.averageRating) > 0)
  const average = rated.length > 0 ? rated.reduce((sum, exp) => sum + Number(exp.averageRating), 0) / rated.length : 0
  const totalReviews = experiences.reduce((sum, exp) => sum + Number(exp.totalReviews ?? 0), 0)
  const categories = [...new Set(experiences.flatMap((exp) => (exp.categories ?? []).map((category) => category.name)))]
  const photos = experiences.map((exp) => resolveMediaUrl(exp.coverImageUrl)).filter(Boolean)
  const cover = photos[0] ?? ''
  const place = [company.municipalityName, company.departmentName].filter(Boolean).join(', ')
  const firstWithMap = experiences.find((exp) => exp.latitude !== null && Number.isFinite(Number(exp.latitude)))
  const facts = [
    ['Correo', company.contactEmail],
    ['Teléfono', company.contactPhone],
    ['WhatsApp', company.whatsapp],
  ].filter(([, value]) => value)

  return (
    <div className="w-full px-6 pt-6">
      <nav aria-label="Ruta de navegación" className="text-xs text-muted">
        <Link to="/" className="hover:underline">
          Inicio
        </Link>
        {' / Operadores / '}
        {company.tradeName}
      </nav>

      <header className="mt-4 overflow-hidden rounded-2xl border border-mist bg-surface">
        {cover ? (
          <img src={cover} alt={`Portada de ${company.tradeName}`} className="h-56 w-full object-cover sm:h-64" />
        ) : (
          <div aria-hidden="true" className="h-40 w-full bg-gradient-to-r from-info-soft to-mist sm:h-48" />
        )}
        <div className="flex flex-wrap items-center gap-6 p-6 sm:px-8">
          {company.logoUrl ? (
            <img
              src={resolveMediaUrl(company.logoUrl)}
              alt={company.tradeName}
              className="size-20 shrink-0 rounded-2xl border border-mist object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="grid size-20 shrink-0 place-items-center rounded-2xl border border-mist bg-info-soft text-2xl font-bold text-brand"
            >
              {company.tradeName?.slice(0, 2).toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-extrabold text-ink">{company.tradeName}</h1>
              <span className="rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">
                Operador verificado
              </span>
            </div>
            {(place || company.address) && (
              <p className="mt-2 text-sm text-muted">{[company.address, place].filter(Boolean).join(' · ')}</p>
            )}
            <p className="mt-1 text-sm font-semibold text-ink">
              ★ {average > 0 ? average.toFixed(1) : 'Nuevo'}
              {totalReviews > 0 ? ` · ${totalReviews} reseñas` : ''} · {experiences.length}{' '}
              {experiences.length === 1 ? 'experiencia publicada' : 'experiencias publicadas'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {shareNotice && (
              <span role="status" className="text-xs text-muted">
                {shareNotice}
              </span>
            )}
            <button type="button" onClick={handleShare} className={outlineButton}>
              Compartir
            </button>
            <a href="#experiencias" className={primaryButton}>
              Ver experiencias
            </a>
          </div>
        </div>
      </header>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <section className={cardClass} aria-labelledby="empresa-sobre">
            <h2 id="empresa-sobre" className="text-2xl font-bold text-ink">
              Sobre {company.tradeName}
            </h2>
            <p className="mt-3 whitespace-pre-line text-muted">
              {company.description || 'Este operador aún no ha agregado una descripción.'}
            </p>
            {categories.length > 0 && (
              <>
                <h3 className="mt-5 text-sm font-semibold text-ink">Qué ofrecemos</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {categories.map((name) => (
                    <li key={name} className="rounded-full bg-info-soft px-3 py-1 text-xs font-semibold text-brand">
                      {name}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {(facts.length > 0 || company.website) && (
              <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
                {facts.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-muted">{label}</dt>
                    <dd className="text-sm font-semibold text-ink">{value}</dd>
                  </div>
                ))}
                {company.website && (
                  <div>
                    <dt className="text-xs text-muted">Sitio web</dt>
                    <dd className="text-sm font-semibold">
                      <a href={company.website} target="_blank" rel="noreferrer" className="text-brand underline">
                        Visitar sitio
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </section>

          {photos.length > 0 && (
            <section className={cardClass} aria-labelledby="empresa-galeria">
              <h2 id="empresa-galeria" className="text-2xl font-bold text-ink">
                Galería
              </h2>
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {photos.map((photo, index) => (
                  <li key={`${photo}-${index}`}>
                    <img
                      src={photo}
                      alt={`${company.tradeName}: foto ${index + 1}`}
                      loading="lazy"
                      className="aspect-[4/3] w-full rounded-xl object-cover"
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="space-y-6">
          {firstWithMap && (
            <section className={cardClass} aria-labelledby="empresa-ubicacion">
              <h2 id="empresa-ubicacion" className="text-xl font-bold text-ink">
                Dónde encontrarnos
              </h2>
              <div className="mt-4">
                <LeafletMap
                  position={{ lat: Number(firstWithMap.latitude), lng: Number(firstWithMap.longitude) }}
                  label={`Ubicación de ${company.tradeName}`}
                  className="h-56"
                />
              </div>
              {company.address && <p className="mt-3 text-sm text-muted">{company.address}</p>}
            </section>
          )}

          <section className={cardClass} aria-labelledby="empresa-contacto">
            <h2 id="empresa-contacto" className="text-xl font-bold text-ink">
              Contacto
            </h2>
            <p className="mt-2 text-sm text-muted">Resuelve tus dudas antes de reservar.</p>
            {user && company.contactEmail ? (
              <a href={`mailto:${company.contactEmail}`} className={`${outlineButton} mt-4 block text-center`}>
                Escribir a la empresa
              </a>
            ) : (
              <>
                <Link to="/login" className={`${outlineButton} mt-4 block text-center`}>
                  Escribir a la empresa
                </Link>
                <p className="mt-2 text-xs text-muted">Inicia sesión para enviar un mensaje.</p>
              </>
            )}
          </section>
        </div>
      </div>

      <section id="experiencias" className="mt-10 scroll-mt-6 pb-4" aria-labelledby="empresa-experiencias">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="empresa-experiencias" className="text-2xl font-extrabold text-ink">
            Experiencias de {company.tradeName}
          </h2>
          <p className="text-sm text-muted">
            {experiences.length} {experiences.length === 1 ? 'experiencia disponible' : 'experiencias disponibles'}
          </p>
        </div>
        {experiences.length === 0 ? (
          <EmptyState size="note" className="mt-4" description="Esta empresa aún no tiene experiencias publicadas." />
        ) : (
          <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {experiences.map((exp) => (
              <li key={exp.id}>
                <ExperienceCard
                  slug={exp.slug}
                  image={exp.coverImageUrl}
                  location={`${exp.municipalityName}, ${exp.departmentName}`}
                  rating={exp.averageRating}
                  title={exp.title}
                  details={`${formatDuration(exp.durationMinutes)} · ${exp.shortDescription}`}
                  price={exp.price}
                  spots={exp.hasLimitedCapacity ? exp.maxPeople : 'Abierto'}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default CompanyProfile
