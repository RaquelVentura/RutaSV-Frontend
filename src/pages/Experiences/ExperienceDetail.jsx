import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import PhotoGallery from '../../components/experience/PhotoGallery.jsx'
import SlotCalendar from '../../components/experience/SlotCalendar.jsx'
import LeafletMap from '../../components/map/LeafletMap.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { Roles } from '../../lib/roles.js'
import { buttonClass } from '../../components/ui/buttonStyles.js'
import {
  addFavorite,
  getExperienceAvailabilities,
  getMyFavoriteIds,
  removeFavorite,
} from '../../lib/bookingApi.js'
import {
  extractApiError,
  getExperienceBySlugOrId,
} from '../../lib/catalogApi.js'
import { categoryLabel } from '../../lib/categorySlug.js'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'
import { currentLocale } from '../../i18n/index.js'
import {
  difficultyLabels,
  formatCurrency,
  formatDateReadable,
  formatDuration,
} from '../../lib/formatters.js'
import { notify } from '../../lib/notify.js'
import { getExperienceReviews } from '../../lib/reviewsApi.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'

const fallbackPhoto =
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=75'

function splitLines(text) {
  if (!text) return []
  return text
    .split(/\r?\n|•/)
    .map((line) => line.trim())
    .filter(Boolean)
}

function ExperienceDetail() {
  const { t } = useTranslation()
  const { slug } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isAuthenticated } = useAuth()

  const [experience, setExperience] = useState(null)
  const [availabilities, setAvailabilities] = useState([])
  const [reviews, setReviews] = useState([])
  const [selectedAvailabilityId, setSelectedAvailabilityId] = useState('')
  const [peopleCount, setPeopleCount] = useState(1)
  const [isFavorite, setIsFavorite] = useState(false)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [shareNotice, setShareNotice] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setNotFound(false)
      setErrorMessage('')
      try {
        const exp = await getExperienceBySlugOrId(slug)
        if (cancelled) return
        setExperience(exp)
        setPeopleCount(Math.max(1, Number(exp.minPeople ?? 1)))

        const slots = await getExperienceAvailabilities(exp.id)
        if (cancelled) return
        setAvailabilities(slots)
        const firstOpen = slots.find((s) => s.status === 'ABIERTA' && s.availableSpots > 0)
        setSelectedAvailabilityId(firstOpen?.id ?? '')

        getExperienceReviews(exp.id, { pageNumber: 1, pageSize: 10 })
          .then((res) => {
            if (!cancelled) setReviews(Array.isArray(res?.data) ? res.data : [])
          })
          .catch(() => {
            if (!cancelled) setReviews([])
          })
      } catch (error) {
        if (cancelled) return
        const parsed = extractApiError(error, t('detail.loadError'))
        if (parsed.status === 404) {
          setNotFound(true)
        } else {
          setErrorMessage(parsed.message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
    // Cambiar de idioma no debe volver a cargar la experiencia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])

  useEffect(() => {
    if (!isAuthenticated || !experience?.id) return
    let cancelled = false
    getMyFavoriteIds()
      .then((ids) => {
        if (!cancelled) setIsFavorite(ids.includes(experience.id))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [isAuthenticated, experience?.id])

  const effectiveFavorite = isAuthenticated && isFavorite

  const selectedSlot = useMemo(
    () => availabilities.find((s) => s.id === selectedAvailabilityId) ?? null,
    [availabilities, selectedAvailabilityId],
  )

  const maxAllowedPeople = useMemo(() => {
    if (!experience) return 10
    const expMax = experience.hasLimitedCapacity && experience.maxPeople ? Number(experience.maxPeople) : 50
    const slotMax = selectedSlot ? Number(selectedSlot.availableSpots) : expMax
    return Math.max(Number(experience.minPeople ?? 1), Math.min(expMax, slotMax))
  }, [experience, selectedSlot])

  async function handleToggleFavorite() {
    if (!experience) return
    if (!isAuthenticated) {
      notify.error(t('detail.loginForFavorite'))
      navigate('/login', { state: { from: location } })
      return
    }
    try {
      if (effectiveFavorite) {
        await removeFavorite(experience.id)
        setIsFavorite(false)
        notify.success(t('detail.favoriteRemoved'))
      } else {
        await addFavorite(experience.id)
        setIsFavorite(true)
        notify.success(t('detail.favoriteAdded'))
      }
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setShareNotice(t('common.linkCopied'))
    } catch {
      setShareNotice(t('common.linkCopyFailed'))
    }
  }

  function handleProceedToBook() {
    if (!experience) return
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } })
      return
    }
    if (user && !user.emailVerified) {
      notify.error(t('detail.verifyBeforeBooking'))
      navigate('/verify-email')
      return
    }
    if (!selectedSlot) {
      notify.error(t('detail.selectSlot'))
      return
    }

    navigate('/turista/reservar', {
      state: {
        experience,
        availability: selectedSlot,
        peopleCount,
      },
    })
  }

  if (loading) {
    return (
      <LoadingIndicator label={t('detail.loading')} className="min-h-96" />
    )
  }

  if (notFound || !experience) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 text-center">
        <h1 className="text-3xl font-bold text-ink">{t('detail.notFoundTitle')}</h1>
        <p className="mt-2 text-sm text-muted">
          {errorMessage || t('detail.notFoundText')}
        </p>
        <Link
          to="/experiencias"
          className="mt-6 inline-block rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          {t('detail.backToExplorer')}
        </Link>
      </div>
    )
  }

  const photos =
    experience.images?.length > 0
      ? experience.images.map((img) => resolveMediaUrl(img.url) || fallbackPhoto)
      : [fallbackPhoto]

  const unitPrice = selectedSlot ? Number(selectedSlot.effectivePrice) : Number(experience.price)
  const totalAmount = unitPrice * peopleCount
  const includesList = splitLines(experience.includes)
  const excludesList = splitLines(experience.excludes)
  const bringList = splitLines(experience.whatToBring)
  const openSlots = availabilities.filter((s) => s.status === 'ABIERTA' && s.availableSpots > 0)

  const spotsByDate = {}
  for (const slot of openSlots) {
    const day = String(slot.date).slice(0, 10)
    spotsByDate[day] = (spotsByDate[day] ?? 0) + Number(slot.availableSpots)
  }
  const selectedDate = selectedSlot ? String(selectedSlot.date).slice(0, 10) : ''
  const daySlots = openSlots.filter((slot) => String(slot.date).slice(0, 10) === selectedDate)
  const rating = Number(experience.averageRating ?? 0)
  const outlineButton =
    'rounded-xl border border-mist bg-surface px-4 py-2 text-sm font-semibold text-ink transition hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-brand'

  function chooseSlot(slot) {
    setSelectedAvailabilityId(slot.id)
    setPeopleCount((prev) => Math.min(Math.max(Number(experience.minPeople ?? 1), prev), slot.availableSpots))
  }

  function chooseDate(day) {
    const first = openSlots.find((slot) => String(slot.date).slice(0, 10) === day)
    if (first) chooseSlot(first)
  }

  // En móvil el panel de reserva queda al final; esta barra lo trae a la vista.
  // Va encima de la barra inferior, que admin y operador no tienen.
  const hasBottomNav = user?.role !== Roles.ADMIN && user?.role !== Roles.OPERADOR
  function scrollToBooking() {
    document.getElementById('reservar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="w-full px-6 pt-6 max-lg:pb-24">
      <nav aria-label={t('detail.breadcrumb')} className="text-xs text-muted">
        <Link to="/" className="hover:underline">
          {t('common.home')}
        </Link>
        {' / '}
        <Link to="/experiencias" className="hover:underline">
          {t('detail.experiences')}
        </Link>
        {experience.departmentName && ` / ${experience.departmentName}`}
        {experience.municipalityName && ` / ${experience.municipalityName}`}
      </nav>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="inline-block rounded-full bg-info-soft px-3 py-1 text-xs font-semibold text-muted">
            {[
              experience.categories?.[0]?.name && categoryLabel(experience.categories[0].name),
              experience.difficulty
                ? t('detail.difficulty', { level: (difficultyLabels[experience.difficulty] ?? experience.difficulty).toLowerCase() })
                : null,
            ]
              .filter(Boolean)
              .join(' · ') || t('detail.localExperience')}
          </p>
          <h1 className="mt-3 text-4xl font-extrabold text-ink">{experience.title}</h1>
          <p className="mt-2 text-sm text-muted">
            ★ {rating > 0 ? rating.toFixed(1) : t('card.new')}
            {experience.totalReviews > 0 ? ` · ${t('common.reviews', { count: experience.totalReviews })}` : ''} ·{' '}
            {experience.municipalityName},{' '}
            {experience.departmentName}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {shareNotice && (
            <span role="status" className="text-xs text-muted">
              {shareNotice}
            </span>
          )}
          <button type="button" onClick={handleToggleFavorite} aria-pressed={effectiveFavorite} className={outlineButton}>
            {effectiveFavorite ? t('detail.saved') : t('detail.addFavorite')}
          </button>
          <button type="button" onClick={handleShare} className={outlineButton}>
            {t('common.share')}
          </button>
        </div>
      </header>

      <div className="mt-6">
        <PhotoGallery photos={photos} title={experience.title} totalPhotos={photos.length} />
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-8">
          {experience.company && (
            <section className="flex flex-wrap items-center justify-between gap-3 border-b border-mist pb-6">
              <div className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-xl text-success"
                >
                  ≋
                </span>
                <div>
                  <p className="text-lg font-bold text-ink">
                    {t('detail.host')}{' '}
                    <Link to={`/empresas/${experience.company.id}`} className="hover:text-brand hover:underline">
                      {experience.company.tradeName}
                    </Link>
                  </p>
                  <p className="text-sm text-muted">
                    {experience.autoConfirmation ? t('detail.instantConfirmation') : t('detail.operatorConfirmation')}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">
                {t('detail.localOperator')}
              </span>
            </section>
          )}

          <ul className="flex flex-wrap gap-x-8 gap-y-2 text-sm font-semibold text-ink">
            <li>{formatDuration(experience.durationMinutes)}</li>
            <li>
              {experience.hasLimitedCapacity && experience.maxPeople
                ? t('detail.upTo', { count: experience.maxPeople })
                : t('detail.minimum', { count: experience.minPeople ?? 1 })}
            </li>
            {experience.difficulty && <li>{difficultyLabels[experience.difficulty] ?? experience.difficulty}</li>}
          </ul>

          <section>
            <h2 className="text-2xl font-bold text-ink">{experience.shortDescription}</h2>
            <p className="mt-3 whitespace-pre-line text-muted">{experience.description}</p>
          </section>

          {(includesList.length > 0 || excludesList.length > 0 || bringList.length > 0) && (
            <section className="border-t border-mist pt-8">
              <h2 className="text-2xl font-bold text-ink">{t('detail.includes')}</h2>
              {includesList.length > 0 && (
                <ul className="mt-4 grid gap-3 text-sm text-ink sm:grid-cols-2">
                  {includesList.map((item, idx) => (
                    <li key={idx}>✓ {item}</li>
                  ))}
                </ul>
              )}
              {excludesList.length > 0 && (
                <p className="mt-4 text-xs text-muted">{t('detail.excludes', { items: excludesList.join(', ') })}</p>
              )}
              {bringList.length > 0 && (
                <p className="mt-2 text-xs text-muted">{t('detail.bring', { items: bringList.join(', ') })}</p>
              )}
            </section>
          )}

          <section className="border-t border-mist pt-8">
            <h2 className="text-2xl font-bold text-ink">{t('detail.meetingPoint')}</h2>
            {experience.referenceAddress && <p className="mt-2 text-sm text-muted">{experience.referenceAddress}</p>}
            <div className="mt-4">
              <LeafletMap
                position={{ lat: Number(experience.latitude), lng: Number(experience.longitude) }}
                label={t('common.locationOf', { name: experience.title })}
                className="h-72"
              />
            </div>
          </section>

          <section className="border-t border-mist pt-8">
            <h2 className="text-2xl font-bold text-ink">{t('detail.beforeBooking')}</h2>
            <p className="mt-2 text-sm text-muted">{t('detail.cancellation')}</p>
            {experience.company && (
              <figure className="mt-5 rounded-2xl border border-mist bg-surface p-6">
                <p className="text-lg font-bold text-ink">
                  ★ {rating > 0 ? rating.toFixed(1) : t('card.new')}
                  {experience.totalReviews > 0 ? ` · ${t('common.reviews', { count: experience.totalReviews })}` : ''}
                </p>
                {experience.company.description && (
                  <figcaption className="mt-3 text-sm text-muted">{experience.company.description}</figcaption>
                )}
                <Link
                  to={`/empresas/${experience.company.id}`}
                  className="mt-4 inline-block rounded-xl border border-brand px-5 py-2.5 text-sm font-semibold text-brand hover:bg-brand hover:text-white"
                >
                  {t('detail.companyProfile')}
                </Link>
              </figure>
            )}
          </section>

          <section aria-labelledby="experience-reviews-heading" className="border-t border-mist pt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="experience-reviews-heading" className="text-2xl font-bold text-ink">
                {t('detail.reviewsTitle')}
              </h2>
              {experience.totalReviews > 0 && (
                <span className="text-sm font-semibold text-brand">
                  ★ {rating.toFixed(1)} · {t('common.reviews', { count: experience.totalReviews })}
                </span>
              )}
            </div>

            {reviews.length > 0 ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {reviews.map((review) => {
                  const stars = Math.min(5, Math.max(1, Number(review.rating || 0)))
                  return (
                    <article
                      key={review.id}
                      className="flex flex-col rounded-2xl border border-mist bg-surface p-5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{review.visitorName}</p>
                          {review.createdAt && (
                            <p className="mt-0.5 text-xs text-muted">
                              {new Intl.DateTimeFormat(currentLocale(), {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                timeZone: 'America/El_Salvador',
                              }).format(new Date(review.createdAt))}
                            </p>
                          )}
                        </div>
                        <span
                          className="shrink-0 text-xs font-bold tracking-wide text-amber-600"
                          aria-label={t('detail.stars', { count: stars })}
                        >
                          {'★'.repeat(stars)}
                          {'☆'.repeat(5 - stars)}
                        </span>
                      </div>

                      {review.title && (
                        <p className="mt-3 text-sm font-semibold text-ink">{review.title}</p>
                      )}
                      {review.comment && (
                        <p className="mt-2 flex-1 text-sm leading-6 text-muted">{review.comment}</p>
                      )}

                      {review.operatorReply && (
                        <div className="mt-4 rounded-xl border border-mist bg-canvas p-3 text-xs">
                          <p className="font-bold text-ink">{t('detail.hostReply')}</p>
                          <p className="mt-1 text-muted">{review.operatorReply}</p>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            ) : (
              <p className="mt-4 rounded-2xl border border-dashed border-mist bg-canvas px-5 py-6 text-sm text-muted">
                {t('detail.noReviews')}{' '}
                <Link to="/turista/mi-actividad/reservas" className="font-semibold text-brand hover:underline">
                  {t('detail.myReservations')}
                </Link>
                .
              </p>
            )}
          </section>
        </div>

        <aside
          id="reservar"
          aria-label={t('detail.bookLabel')}
          className="h-fit scroll-mt-6 rounded-2xl border border-mist bg-surface p-6 shadow-sm lg:sticky lg:top-6"
        >
          <p className="text-3xl font-extrabold text-ink">{formatCurrency(unitPrice, experience.currency)} USD</p>
          <p className="mt-1 text-sm text-muted">
            {t('detail.perPerson')}
            {selectedSlot?.specialPrice != null ? ` · ${t('detail.specialRate')}` : ''}
          </p>

          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold text-ink">{t('detail.step1')}</p>
            {openSlots.length === 0 ? (
              <div className="rounded-xl border border-dashed border-mist bg-canvas p-4 text-sm text-muted">
                {t('detail.noSlots')}
              </div>
            ) : (
              <>
                <SlotCalendar spotsByDate={spotsByDate} selectedDate={selectedDate} onSelect={chooseDate} />
                {selectedDate && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-semibold text-brand" role="status">
                      {formatDateReadable(selectedDate)}
                    </p>
                    {daySlots.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => chooseSlot(slot)}
                        aria-pressed={slot.id === selectedAvailabilityId}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm transition ${
                          slot.id === selectedAvailabilityId
                            ? 'border-brand bg-info-soft text-ink'
                            : 'border-mist bg-canvas text-ink hover:border-brand/50'
                        }`}
                      >
                        <span className="font-semibold">
                          {slot.startTime}
                          {slot.endTime ? ` – ${slot.endTime}` : ''}
                        </span>
                        <span className="text-right text-xs text-muted">
                          <span className="block text-sm font-bold text-brand">
                            {formatCurrency(slot.effectivePrice, slot.currency)}
                          </span>
                          {t('detail.slotSpots', { count: slot.availableSpots })}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-5 space-y-2">
            <label htmlFor="booking-people" className="block text-sm font-semibold text-ink">
              {t('detail.step2')}
            </label>
            <div className="flex items-center justify-between rounded-xl border border-mist bg-canvas px-4 py-2.5">
              <button
                type="button"
                aria-label={t('detail.decrease')}
                disabled={peopleCount <= Number(experience.minPeople ?? 1)}
                onClick={() => setPeopleCount((c) => Math.max(Number(experience.minPeople ?? 1), c - 1))}
                className="grid size-8 place-items-center rounded-full border border-mist bg-surface text-base font-bold text-ink disabled:opacity-40"
              >
                −
              </button>
              <span id="booking-people" className="text-base font-bold text-ink">
                {t('common.people', { count: peopleCount })}
              </span>
              <button
                type="button"
                aria-label={t('detail.increase')}
                disabled={peopleCount >= maxAllowedPeople}
                onClick={() => setPeopleCount((c) => Math.min(maxAllowedPeople, c + 1))}
                className="grid size-8 place-items-center rounded-full border border-mist bg-surface text-base font-bold text-ink disabled:opacity-40"
              >
                +
              </button>
            </div>
          </div>

          <dl className="mt-5 space-y-2 border-t border-mist pt-4 text-sm">
            <div className="flex justify-between text-muted">
              <dt>
                {formatCurrency(unitPrice, experience.currency)} × {peopleCount}
              </dt>
              <dd>{formatCurrency(totalAmount, experience.currency)}</dd>
            </div>
            <div className="flex justify-between text-base font-bold text-ink">
              <dt>{t('detail.total')}</dt>
              <dd>{formatCurrency(totalAmount, experience.currency)}</dd>
            </div>
          </dl>

          {isAuthenticated && user && !user.emailVerified && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              {t('detail.verifyNotice')}{' '}
              <Link to="/verify-email" className="font-bold underline">
                {t('detail.verifyNow')}
              </Link>
            </div>
          )}

          <button
            type="button"
            disabled={openSlots.length === 0 || !selectedSlot}
            onClick={handleProceedToBook}
            className="mt-5 w-full rounded-xl bg-accent px-5 py-3 text-sm font-bold text-ink shadow-sm transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAuthenticated ? t('detail.continue') : t('detail.loginToBook')}
          </button>
        </aside>
      </div>

      <div
        className={`fixed inset-x-0 z-30 flex items-center justify-between gap-4 border-t border-mist bg-surface/95 px-6 py-3 shadow-[0_-6px_20px_rgb(16_47_59/0.08)] backdrop-blur lg:hidden ${
          hasBottomNav ? 'bottom-[3.75rem] md:bottom-0' : 'bottom-0'
        }`}
      >
        <p className="min-w-0 text-sm text-muted">
          <span className="block text-lg font-extrabold text-ink">
            {formatCurrency(unitPrice, experience.currency)} USD
          </span>
          {t('detail.perPerson')}
        </p>
        <button type="button" onClick={scrollToBooking} className={buttonClass('accent', 'shrink-0 px-6')}>
          {t('detail.bookNow')}
        </button>
      </div>
    </div>
  )
}

export default ExperienceDetail
