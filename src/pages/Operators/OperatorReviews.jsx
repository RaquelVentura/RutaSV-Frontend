import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n, { currentLocale } from '../../i18n/index.js'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import OperatorReviewKpis from '../../components/operator/OperatorReviewKpis.jsx'
import { extractApiError, getMyExperiences } from '../../lib/catalogApi.js'
import {
  getOperatorReviews,
  replyToOperatorReview,
} from '../../lib/reviewsApi.js'

const ratingFilters = [
  { value: '', label: '' },
  { value: '5', label: '5 ★' },
  { value: '4', label: '4 ★' },
  { value: '3', label: '3 ★' },
  { value: '2', label: '2 ★' },
  { value: '1', label: '1 ★' },
]

function formatReviewDate(isoDate) {
  if (!isoDate) return ''
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return String(isoDate)
  return new Intl.DateTimeFormat(currentLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/El_Salvador',
  }).format(parsed)
}

function OperatorReviews() {
  const { t } = useTranslation()
  const [experiences, setExperiences] = useState([])
  const [experienceId, setExperienceId] = useState('')
  const [period, setPeriod] = useState('all')
  const [customRange, setCustomRange] = useState({ from: '', to: '' })
  const [ratingFilter, setRatingFilter] = useState('')

  const [reviews, setReviews] = useState([])
  const [loadingReviews, setLoadingReviews] = useState(true)
  const [reviewsError, setReviewsError] = useState('')

  const [openReviewId, setOpenReviewId] = useState(null)
  const [replyDrafts, setReplyDrafts] = useState({})
  const [submittingId, setSubmittingId] = useState(null)
  const [notice, setNotice] = useState(null)
  const [kpiRefreshKey, setKpiRefreshKey] = useState(0)

  const invalidCustomRange = Boolean(
    period === 'custom' && customRange.from && customRange.to && customRange.from > customRange.to,
  )

  useEffect(() => {
    let active = true
    getMyExperiences({ pageNumber: 1, pageSize: 100 })
      .then((response) => {
        if (active) setExperiences(response?.data ?? [])
      })
      .catch(() => {
        if (active) setExperiences([])
      })
    return () => {
      active = false
    }
  }, [])

  const loadReviews = useCallback(() => {
    if (invalidCustomRange) return () => {}

    let active = true
    Promise.resolve().then(() => {
      if (!active) return
      setLoadingReviews(true)
      setReviewsError('')
    })

    getOperatorReviews({
      pageNumber: 1,
      pageSize: 50,
      experienceId: experienceId || undefined,
      rating: ratingFilter ? Number(ratingFilter) : undefined,
      period,
      from: period === 'custom' ? customRange.from || undefined : undefined,
      to: period === 'custom' ? customRange.to || undefined : undefined,
    })
      .then((response) => {
        if (!active) return
        const items = Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response)
            ? response
            : []
        setReviews(items)
      })
      .catch((error) => {
        if (!active) return
        setReviewsError(extractApiError(error, i18n.t('operatorReviews.loadError')).message)
        setReviews([])
      })
      .finally(() => {
        if (active) setLoadingReviews(false)
      })

    return () => {
      active = false
    }
  }, [experienceId, ratingFilter, period, customRange.from, customRange.to, invalidCustomRange])

  useEffect(() => {
    return loadReviews()
  }, [loadReviews])

  async function handleReply(event, reviewId) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const reply = String(formData.get('reply') ?? '').trim()
    if (!reply) return

    setSubmittingId(reviewId)
    setNotice(null)

    try {
      const updated = await replyToOperatorReview(reviewId, reply)
      setReviews((current) =>
        current.map((item) =>
          item.id === reviewId
            ? {
                ...item,
                operatorReply: updated?.operatorReply ?? reply,
                repliedAt: updated?.repliedAt ?? new Date().toISOString(),
              }
            : item,
        ),
      )
      setOpenReviewId(null)
      setKpiRefreshKey((prev) => prev + 1)
      setNotice({
        type: 'success',
        text: t('operatorReviews.saved'),
      })
    } catch (error) {
      setNotice({
        type: 'error',
        text: extractApiError(error, t('operatorReviews.saveError')).message,
      })
    } finally {
      setSubmittingId(null)
    }
  }

  return (
    <div className="space-y-7 lg:space-y-9">
      <header>
        <p className="text-xs font-bold uppercase tracking-wide text-brand">{t('operatorNav.panelTitle')}</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{t('operatorReviews.title')}</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          {t('operatorReviews.subtitle')}
        </p>
      </header>

      <OperatorReviewKpis
        key={kpiRefreshKey}
        experiences={experiences}
        selectedExperienceId={experienceId}
        onExperienceChange={setExperienceId}
        selectedPeriod={period}
        onPeriodChange={setPeriod}
        customRange={customRange}
        onCustomRangeChange={setCustomRange}
      />

      {notice && (
        <FloatingNotice key={notice.text} tone={notice.type === 'error' ? 'error' : 'success'}>
          {notice.text}
        </FloatingNotice>
      )}

      <section aria-labelledby="operator-reviews-list-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="operator-reviews-list-heading" className="text-lg font-bold text-ink">
              {t('operatorReviews.listTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {t('operatorReviews.listText')}
            </p>
          </div>

          <div
            role="group"
            aria-label={t('operatorReviews.filterStars')}
            className="flex flex-wrap items-center gap-1.5"
          >
            {ratingFilters.map((opt) => {
              const active = ratingFilter === opt.value
              return (
                <button
                  key={opt.value || 'all'}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRatingFilter(opt.value)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-brand text-white shadow-xs'
                      : 'border border-mist bg-surface text-muted hover:border-brand hover:text-brand'
                  }`}
                >
                  {opt.value ? opt.label : t('operatorReviews.allStars')}
                </button>
              )
            })}
          </div>
        </div>

        {reviewsError && (
          <p role="alert" className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-xs font-medium text-danger">
            {reviewsError}
          </p>
        )}

        {loadingReviews ? (
          <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3" role="status">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="min-h-48 animate-pulse rounded-2xl border border-mist bg-surface p-5 shadow-sm"
              >
                <div className="h-4 w-32 rounded bg-mist" />
                <div className="mt-2 h-3 w-44 rounded bg-mist" />
                <div className="mt-6 space-y-2">
                  <div className="h-3 w-full rounded bg-mist" />
                  <div className="h-3 w-4/5 rounded bg-mist" />
                </div>
              </div>
            ))}
          </div>
        ) : reviews.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3" aria-label={t('operatorReviews.listLabel')}>
            {reviews.map((review) => {
              const isOpen = openReviewId === review.id
              const formId = `review-reply-${review.id}`
              const numericRating = Math.min(5, Math.max(1, Number(review.rating || 0)))
              const replyText = review.operatorReply ?? ''

              return (
                <article
                  key={review.id}
                  className="flex min-h-56 flex-col rounded-2xl border border-mist bg-surface p-5 shadow-sm transition hover:shadow-md lg:p-6"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-ink">{review.visitorName}</h3>
                      <p className="mt-1 truncate text-xs text-muted">{review.experienceTitle}</p>
                    </div>
                    <span
                      className="shrink-0 rounded-full bg-info-soft px-2.5 py-1 text-xs font-bold text-brand"
                      aria-label={t('common.starsOf5', { value: numericRating })}
                    >
                      {'★'.repeat(numericRating)}
                      {'☆'.repeat(5 - numericRating)}
                    </span>
                  </div>

                  {review.title && (
                    <p className="mt-4 text-sm font-semibold text-ink">{review.title}</p>
                  )}

                  <p className="my-4 flex-1 text-sm leading-6 text-muted">
                    {review.comment || t('operatorReviews.noComment')}
                  </p>

                  {replyText && !isOpen && (
                    <div className="mb-4 rounded-xl border border-mist bg-canvas p-4">
                      <p className="text-xs font-bold text-ink">{t('operatorReviews.yourReply')}</p>
                      <p className="mt-1 text-sm leading-5 text-muted">{replyText}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-mist pt-4">
                    <span className="text-xs text-muted">{formatReviewDate(review.createdAt)}</span>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={formId}
                      onClick={() => {
                        setOpenReviewId((current) => (current === review.id ? null : review.id))
                        setNotice(null)
                      }}
                      className="text-sm font-semibold text-brand hover:text-brand-dark"
                    >
                      {isOpen ? t('common.cancel') : replyText ? t('operatorReviews.editReply') : t('operatorReviews.reply')}
                    </button>
                  </div>

                  <div
                    className={`grid transition-all duration-300 ease-in-out ${
                      isOpen ? 'mt-4 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                    aria-hidden={!isOpen}
                  >
                    <div className="overflow-hidden">
                      <form id={formId} onSubmit={(event) => handleReply(event, review.id)} className="grid gap-3">
                        <label htmlFor={`${formId}-text`} className="text-sm font-semibold text-ink">
                          {t('operatorReviews.publicReply')}
                        </label>
                        <textarea
                          id={`${formId}-text`}
                          name="reply"
                          required
                          rows="3"
                          value={replyDrafts[review.id] ?? replyText}
                          onChange={(event) => {
                            const value = event.target.value
                            setReplyDrafts((drafts) => ({ ...drafts, [review.id]: value }))
                          }}
                          tabIndex={isOpen ? 0 : -1}
                          placeholder={t('operatorReviews.placeholder')}
                          className="w-full resize-y rounded-xl border border-mist bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                        />
                        <button
                          type="submit"
                          disabled={submittingId === review.id}
                          tabIndex={isOpen ? 0 : -1}
                          className="justify-self-end rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
                        >
                          {submittingId === review.id ? t('operatorReviews.saving') : t('operatorReviews.save')}
                        </button>
                      </form>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-black/20 bg-white px-5 py-12 text-center">
            <p className="text-base font-extrabold text-ink">{t('common.noData')}</p>
            <p className="mt-1 text-sm text-muted">
              {t('operatorReviews.empty')}
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

export default OperatorReviews
