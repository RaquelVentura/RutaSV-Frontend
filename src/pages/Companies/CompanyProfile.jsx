import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router-dom'
import PageMessage from '../../components/ui/PageMessage.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExperienceCard from '../../components/cards/ExperienceCard.jsx'
import LeafletMap from '../../components/map/LeafletMap.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { extractApiError, getCompanyProfile } from '../../lib/catalogApi.js'
import { categoryLabel } from '../../lib/categorySlug.js'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'
import { formatDuration } from '../../lib/formatters.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'

const outlineButton =
  'rounded-xl border border-mist bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-brand'
const primaryButton =
  'rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand'
const cardClass = 'rounded-2xl border border-mist bg-surface p-6'

function CompanyProfile() {
  const { t } = useTranslation()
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
          setErrorMessage(extractApiError(error, t('company.loadError')).message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
    // Cambiar de idioma no debe volver a cargar el perfil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])

  // Al llegar con #experiencias (por ejemplo desde el panel del admin) baja a esa sección.
  useEffect(() => {
    if (hash && !loading) document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [hash, loading, slug])

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setShareNotice(t('common.linkCopied'))
    } catch {
      setShareNotice(t('common.linkCopyFailed'))
    }
  }

  if (loading) {
    return (
      <LoadingIndicator label={t('company.loading')} className="min-h-96" />
    )
  }

  if (!company) {
    return (
      <PageMessage
        title={t('company.notFound')}
        description={errorMessage}
        action={{ to: '/experiencias', label: t('company.explore') }}
      />
    )
  }

  const experiences = company.experiences ?? []
  const rated = experiences.filter((exp) => Number(exp.averageRating) > 0)
  const average = rated.length > 0 ? rated.reduce((sum, exp) => sum + Number(exp.averageRating), 0) / rated.length : 0
  const totalReviews = experiences.reduce((sum, exp) => sum + Number(exp.totalReviews ?? 0), 0)
  const categories = [...new Set(experiences.flatMap((exp) => (exp.categories ?? []).map((category) => categoryLabel(category.name))))]
  const photos = experiences.map((exp) => resolveMediaUrl(exp.coverImageUrl)).filter(Boolean)
  const cover = photos[0] ?? ''
  const place = [company.municipalityName, company.departmentName].filter(Boolean).join(', ')
  const firstWithMap = experiences.find((exp) => exp.latitude !== null && Number.isFinite(Number(exp.latitude)))
  const facts = [
    [t('company.email'), company.contactEmail],
    [t('company.phone'), company.contactPhone],
    [t('company.whatsapp'), company.whatsapp],
  ].filter(([, value]) => value)

  return (
    <div className="w-full px-6 pt-6">
      <nav aria-label={t('common.breadcrumb')} className="text-xs text-muted">
        <Link to="/" className="hover:underline">
          {t('common.home')}
        </Link>
        {` / ${t('company.operators')} / `}
        {company.tradeName}
      </nav>

      <header className="mt-4 overflow-hidden rounded-2xl border border-mist bg-surface">
        {cover ? (
          <img src={cover} alt={t('company.coverAlt', { name: company.tradeName })} className="h-56 w-full object-cover sm:h-64" />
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
                {t('company.verified')}
              </span>
            </div>
            {(place || company.address) && (
              <p className="mt-2 text-sm text-muted">{[company.address, place].filter(Boolean).join(' · ')}</p>
            )}
            <p className="mt-1 text-sm font-semibold text-ink">
              ★ {average > 0 ? average.toFixed(1) : t('card.new')}
              {totalReviews > 0 ? ` · ${t('common.reviews', { count: totalReviews })}` : ''} ·{' '}
              {t('company.published', { count: experiences.length })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {shareNotice && (
              <span role="status" className="text-xs text-muted">
                {shareNotice}
              </span>
            )}
            <button type="button" onClick={handleShare} className={outlineButton}>
              {t('common.share')}
            </button>
            <a href="#experiencias" className={primaryButton}>
              {t('company.viewExperiences')}
            </a>
          </div>
        </div>
      </header>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <section className={cardClass} aria-labelledby="empresa-sobre">
            <h2 id="empresa-sobre" className="text-2xl font-bold text-ink">
              {t('company.about', { name: company.tradeName })}
            </h2>
            <p className="mt-3 whitespace-pre-line text-muted">
              {company.description || t('company.noDescription')}
            </p>
            {categories.length > 0 && (
              <>
                <h3 className="mt-5 text-sm font-semibold text-ink">{t('company.offer')}</h3>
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
                    <dt className="text-xs text-muted">{t('company.website')}</dt>
                    <dd className="text-sm font-semibold">
                      <a href={company.website} target="_blank" rel="noreferrer" className="text-brand underline">
                        {t('company.visit')}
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
                {t('company.gallery')}
              </h2>
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {photos.map((photo, index) => (
                  <li key={`${photo}-${index}`}>
                    <img
                      src={photo}
                      alt={t('company.photoAlt', { name: company.tradeName, number: index + 1 })}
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
                {t('company.findUs')}
              </h2>
              <div className="mt-4">
                <LeafletMap
                  position={{ lat: Number(firstWithMap.latitude), lng: Number(firstWithMap.longitude) }}
                  label={t('common.locationOf', { name: company.tradeName })}
                  className="h-56"
                />
              </div>
              {company.address && <p className="mt-3 text-sm text-muted">{company.address}</p>}
            </section>
          )}

          <section className={cardClass} aria-labelledby="empresa-contacto">
            <h2 id="empresa-contacto" className="text-xl font-bold text-ink">
              {t('company.contact')}
            </h2>
            <p className="mt-2 text-sm text-muted">{t('company.contactText')}</p>
            {user && company.contactEmail ? (
              <a href={`mailto:${company.contactEmail}`} className={`${outlineButton} mt-4 block text-center`}>
                {t('company.write')}
              </a>
            ) : (
              <>
                <Link to="/login" className={`${outlineButton} mt-4 block text-center`}>
                  {t('company.write')}
                </Link>
                <p className="mt-2 text-xs text-muted">{t('company.loginToWrite')}</p>
              </>
            )}
          </section>
        </div>
      </div>

      <section id="experiencias" className="mt-10 scroll-mt-6 pb-4" aria-labelledby="empresa-experiencias">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="empresa-experiencias" className="text-2xl font-extrabold text-ink">
            {t('company.experiencesOf', { name: company.tradeName })}
          </h2>
          <p className="text-sm text-muted">
            {t('company.available', { count: experiences.length })}
          </p>
        </div>
        {experiences.length === 0 ? (
          <EmptyState size="note" className="mt-4" description={t('company.noExperiences')} />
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
                  spots={exp.hasLimitedCapacity ? exp.maxPeople : t('card.open')}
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
