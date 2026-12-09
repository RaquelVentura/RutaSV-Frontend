import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from '../../i18n/index.js'
import { extractApiError, getMyExperiences } from '../../lib/catalogApi.js'
import {
  getOperatorReviewKpis,
  normalizeOperatorReviewKpis,
  reviewKpiPeriods,
} from '../../lib/reviewsApi.js'

function StarIcon({ filled = true, className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={filled ? '0' : '1.5'}
    >
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 0 0-.364 1.118l1.287 3.957c.3.921-.755 1.688-1.54 1.118l-3.368-2.448a1 1 0 0 0-1.175 0l-3.368 2.448c-.784.57-1.838-.197-1.539-1.118l1.287-3.957a1 1 0 0 0-.364-1.118L2.063 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .95-.69l1.286-3.957Z" />
    </svg>
  )
}

function StarRatingVisual({ value }) {
  const rounded = Math.round(Number(value) || 0)
  return (
    <div
      className="flex items-center gap-0.5 text-amber-500"
      aria-label={i18n.t('common.starsOf5', { value: Number(value).toFixed(1) })}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon
          key={star}
          filled={star <= rounded}
          className={`h-4 w-4 ${star <= rounded ? 'text-amber-500' : 'text-mist'}`}
        />
      ))}
    </div>
  )
}

function getRatingQualityMeta(rating) {
  if (rating >= 4.5) {
    return { label: i18n.t('reviewKpis.excellent'), className: 'bg-success-soft text-success' }
  }
  if (rating >= 4.0) {
    return { label: i18n.t('reviewKpis.veryGood'), className: 'bg-info-soft text-brand' }
  }
  if (rating >= 3.0) {
    return { label: i18n.t('reviewKpis.good'), className: 'bg-amber-50 text-amber-900' }
  }
  return { label: i18n.t('reviewKpis.improve'), className: 'bg-danger-soft text-danger' }
}

function getBarColorClass(stars) {
  if (stars >= 4) return 'bg-brand'
  if (stars === 3) return 'bg-amber-500'
  return 'bg-pending'
}

function formatAverage(value) {
  return Number(value).toFixed(1)
}

function KpisSkeleton() {
  return (
    <div
      role="status"
      aria-label={i18n.t('reviewKpis.loading')}
      className="space-y-5 animate-pulse"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="rounded-xl border border-black/10 bg-canvas p-4 sm:p-5"
          >
            <div className="h-3.5 w-28 rounded bg-mist" />
            <div className="mt-4 h-8 w-24 rounded bg-mist" />
            <div className="mt-3 h-3 w-40 rounded bg-mist" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-black/10 bg-canvas p-4 sm:p-5">
        <div className="h-4 w-44 rounded bg-mist" />
        <div className="mt-4 space-y-3">
          {[5, 4, 3, 2, 1].map((row) => (
            <div key={row} className="flex items-center gap-3">
              <div className="h-3 w-12 rounded bg-mist" />
              <div className="h-2.5 flex-1 rounded-full bg-mist" />
              <div className="h-3 w-16 rounded bg-mist" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function OperatorReviewKpis({
  experiences: providedExperiences = null,
  selectedExperienceId,
  onExperienceChange,
  selectedPeriod,
  onPeriodChange,
  customRange,
  onCustomRangeChange,
  initialData = null,
  fetchKpis = getOperatorReviewKpis,
  fetchExperiences = getMyExperiences,
  onKpisLoaded,
  showExperienceBreakdown = true,
  className = '',
}) {
  const { t } = useTranslation()
  const noDataLabel = t('common.noData')
  const headingId = useId()
  const expSelectId = useId()
  const periodSelectId = useId()
  const fromInputId = useId()
  const toInputId = useId()

  const [internalExperienceId, setInternalExperienceId] = useState('')
  const [internalPeriod, setInternalPeriod] = useState('all')
  const [internalCustomRange, setInternalCustomRange] = useState({ from: '', to: '' })

  const experienceId = selectedExperienceId !== undefined ? selectedExperienceId : internalExperienceId
  const period = selectedPeriod !== undefined ? selectedPeriod : internalPeriod
  const range = customRange !== undefined ? customRange : internalCustomRange

  const [loadedExperiences, setLoadedExperiences] = useState([])
  const [fetchedKpis, setFetchedKpis] = useState(null)
  const [loading, setLoading] = useState(!initialData)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  const handleExperienceChange = useCallback(
    (nextValue) => {
      if (onExperienceChange) {
        onExperienceChange(nextValue)
      } else {
        setInternalExperienceId(nextValue)
      }
    },
    [onExperienceChange],
  )

  const handlePeriodChange = useCallback(
    (nextValue) => {
      if (onPeriodChange) {
        onPeriodChange(nextValue)
      } else {
        setInternalPeriod(nextValue)
      }
    },
    [onPeriodChange],
  )

  const handleRangeChange = useCallback(
    (patch) => {
      const next = { ...range, ...patch }
      if (onCustomRangeChange) {
        onCustomRangeChange(next)
      } else {
        setInternalCustomRange(next)
      }
    },
    [range, onCustomRangeChange],
  )

  // Cargar las experiencias del propio negocio si el padre no las pasó
  useEffect(() => {
    if (providedExperiences !== null || initialData !== null) return undefined

    let active = true
    fetchExperiences({ pageNumber: 1, pageSize: 100 })
      .then((response) => {
        if (!active) return
        const items = Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response)
            ? response
            : []
        setLoadedExperiences(items)
      })
      .catch(() => {
        if (active) setLoadedExperiences([])
      })

    return () => {
      active = false
    }
  }, [providedExperiences, initialData, fetchExperiences])

  const invalidCustomRange = Boolean(
    period === 'custom' && range.from && range.to && range.from > range.to,
  )

  useEffect(() => {
    if (initialData !== null) return undefined
    if (invalidCustomRange) {
      return undefined
    }

    let active = true

    Promise.resolve().then(() => {
      if (!active) return
      setLoading(true)
      setError('')
    })

    fetchKpis({
      experienceId: experienceId || undefined,
      period,
      from: period === 'custom' ? range.from || undefined : undefined,
      to: period === 'custom' ? range.to || undefined : undefined,
    })
      .then((data) => {
        if (!active) return
        const normalized = normalizeOperatorReviewKpis(data)
        setFetchedKpis(normalized)
        onKpisLoaded?.(normalized)
      })
      .catch((err) => {
        if (!active) return
        const parsed = extractApiError(err, i18n.t('reviewKpis.loadError'))
        setError(parsed.message)
        setFetchedKpis(normalizeOperatorReviewKpis(null))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [
    experienceId,
    period,
    range.from,
    range.to,
    invalidCustomRange,
    initialData,
    fetchKpis,
    onKpisLoaded,
    reloadTick,
  ])

  const kpis = useMemo(
    () => (initialData !== null ? normalizeOperatorReviewKpis(initialData) : fetchedKpis),
    [initialData, fetchedKpis],
  )
  const isLoading = initialData !== null ? false : loading

  const experienceOptions = useMemo(() => {
    const source = providedExperiences !== null ? providedExperiences : loadedExperiences
    const map = new Map()

    for (const exp of source) {
      if (exp?.id) {
        map.set(exp.id, exp.title || exp.name || t('common.experience'))
      }
    }

    if (kpis?.byExperience?.length) {
      for (const item of kpis.byExperience) {
        if (item.experienceId && !map.has(item.experienceId)) {
          map.set(item.experienceId, item.experienceTitle)
        }
      }
    }

    return Array.from(map.entries()).map(([id, title]) => ({ id, title }))
  }, [providedExperiences, loadedExperiences, kpis, t])

  const activePeriodLabel =
    reviewKpiPeriods.find((opt) => opt.value === period)?.label ?? t('reviewPeriods.all')

  const activeExperienceLabel = experienceId
    ? experienceOptions.find((exp) => exp.id === experienceId)?.title ??
      kpis?.experienceTitle ??
      t('reviewKpis.selectedExperience')
    : t('reviewKpis.allExperiences')

  const hasActiveFilters = Boolean(
    experienceId || period !== 'all' || range.from || range.to,
  )

  function handleResetFilters() {
    handleExperienceChange('')
    handlePeriodChange('all')
    if (onCustomRangeChange) {
      onCustomRangeChange({ from: '', to: '' })
    } else {
      setInternalCustomRange({ from: '', to: '' })
    }
  }

  const qualityMeta = kpis?.hasData && kpis.averageRating !== null
    ? getRatingQualityMeta(kpis.averageRating)
    : null

  const showBreakdownPanel =
    showExperienceBreakdown &&
    !experienceId &&
    Array.isArray(kpis?.byExperience) &&
    kpis.byExperience.length > 0

  return (
    <section
      aria-labelledby={headingId}
      data-testid="operator-review-kpis"
      className={`space-y-5 rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6 ${className}`.trim()}
    >
      {/* Encabezado y barra de filtros */}
      <div className="flex flex-col gap-4 border-b border-black/10 pb-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id={headingId} className="text-lg font-bold tracking-tight text-ink">
              {t('reviewKpis.title')}
            </h3>
            <span className="inline-flex items-center rounded-full bg-info-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
              {t('reviewKpis.onlyYours')}
            </span>
          </div>
          <p className="mt-1 text-xs leading-5 text-muted">
            {t('reviewKpis.subtitle')}
          </p>
        </div>

        {/* Controles de filtro: experiencia + periodo (+ rango personalizado) */}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="flex min-w-[200px] flex-1 flex-col gap-1 sm:flex-initial">
            <label htmlFor={expSelectId} className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {t('reviewKpis.experience')}
            </label>
            <select
              id={expSelectId}
              aria-label={t('reviewKpis.filterExperience')}
              value={experienceId}
              onChange={(event) => handleExperienceChange(event.target.value)}
              className="min-h-10 w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs font-semibold text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            >
              <option value="">{t('reviewKpis.allExperiences')}</option>
              {experienceOptions.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  {exp.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-w-[175px] flex-1 flex-col gap-1 sm:flex-initial">
            <label htmlFor={periodSelectId} className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {t('reviewKpis.period')}
            </label>
            <select
              id={periodSelectId}
              aria-label={t('reviewKpis.filterPeriod')}
              value={period}
              onChange={(event) => handlePeriodChange(event.target.value)}
              className="min-h-10 w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs font-semibold text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            >
              {reviewKpiPeriods.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="min-h-10 rounded-xl border border-black/15 bg-canvas px-3.5 py-2 text-xs font-semibold text-brand transition hover:border-brand hover:bg-info-soft"
            >
              {t('common.clearFilters')}
            </button>
          )}
        </div>
      </div>

      {/* Selector de fechas cuando el periodo es personalizado */}
      {period === 'custom' && (
        <div className="flex flex-col gap-3 rounded-xl border border-black/10 bg-canvas p-3.5 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="flex flex-1 flex-col gap-1 sm:max-w-[200px]">
            <label htmlFor={fromInputId} className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {t('common.from')}
            </label>
            <input
              id={fromInputId}
              type="date"
              aria-label={t('reviewKpis.fromDate')}
              value={range.from}
              max={range.to || undefined}
              onChange={(event) => handleRangeChange({ from: event.target.value })}
              className="min-h-10 rounded-xl border border-black/15 bg-white px-3 py-2 text-xs font-semibold text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>
          <div className="flex flex-1 flex-col gap-1 sm:max-w-[200px]">
            <label htmlFor={toInputId} className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {t('common.to')}
            </label>
            <input
              id={toInputId}
              type="date"
              aria-label={t('reviewKpis.toDate')}
              value={range.to}
              min={range.from || undefined}
              onChange={(event) => handleRangeChange({ to: event.target.value })}
              className="min-h-10 rounded-xl border border-black/15 bg-white px-3 py-2 text-xs font-semibold text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>
          {invalidCustomRange && (
            <p role="alert" className="text-xs font-semibold text-danger">
              {t('reviewKpis.invalidRange')}
            </p>
          )}
        </div>
      )}

      {/* Estado de carga */}
      {isLoading && <KpisSkeleton />}

      {/* Estado de error */}
      {!isLoading && error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-xs font-medium text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setReloadTick((tick) => tick + 1)}
            className="rounded-lg bg-white px-3 py-1.5 font-semibold text-danger shadow-xs transition hover:bg-danger hover:text-white"
          >
            {t('common.retry')}
          </button>
        </div>
      )}

      {/* Contenido de KPIs */}
      {!isLoading && kpis && (
        <div className="space-y-5">
          {/* Tarjetas KPI principales */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* KPI 1: Calificación promedio */}
            <article
              data-testid="kpi-average-rating"
              className="flex flex-col justify-between rounded-xl border border-black/10 bg-canvas p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {t('reviewKpis.average')}
                </p>
                {qualityMeta && (
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${qualityMeta.className}`}>
                    {qualityMeta.label}
                  </span>
                )}
              </div>

              {kpis.hasData && kpis.averageRating !== null ? (
                <>
                  <div className="my-3 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold tracking-tight text-ink tabular-nums">
                      {formatAverage(kpis.averageRating)}
                    </span>
                    <span className="text-sm font-semibold text-muted">/ 5.0</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <StarRatingVisual value={kpis.averageRating} />
                    <span className="truncate text-xs text-muted">{activePeriodLabel}</span>
                  </div>
                </>
              ) : (
                <>
                  <p className="my-3 text-2xl font-extrabold tracking-tight text-muted">
                    {noDataLabel}
                  </p>
                  <p className="text-xs leading-5 text-muted">
                    {t('reviewKpis.noRatings')}
                  </p>
                </>
              )}
            </article>

            {/* KPI 2: Total de reseñas */}
            <article
              data-testid="kpi-total-reviews"
              className="flex flex-col justify-between rounded-xl border border-black/10 bg-canvas p-4 sm:p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                {t('reviewKpis.total')}
              </p>

              {kpis.hasData ? (
                <>
                  <div className="my-3 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold tracking-tight text-ink tabular-nums">
                      {kpis.totalReviews}
                    </span>
                    <span className="text-xs font-medium text-muted">
                      {t('reviewKpis.visible', { count: kpis.totalReviews })}
                    </span>
                  </div>
                  <p className="truncate text-xs leading-5 text-muted" title={activeExperienceLabel}>
                    {activeExperienceLabel}
                  </p>
                </>
              ) : (
                <>
                  <p className="my-3 text-2xl font-extrabold tracking-tight text-muted">
                    {noDataLabel}
                  </p>
                  <p className="text-xs leading-5 text-muted">
                    {t('reviewKpis.noReviews')}
                  </p>
                </>
              )}
            </article>

            {/* KPI 3: Tasa de respuesta */}
            <article
              data-testid="kpi-response-rate"
              className="flex flex-col justify-between rounded-xl border border-black/10 bg-info-soft/60 p-4 sm:col-span-2 sm:p-5 lg:col-span-1"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-brand">
                {t('reviewKpis.responded')}
              </p>

              {kpis.hasData && kpis.responseRatePercentage !== null ? (
                <>
                  <div className="my-3 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold tracking-tight text-ink tabular-nums">
                      {kpis.responseRatePercentage.toFixed(0)}%
                    </span>
                    <span className="text-xs font-medium text-muted">
                      {t('reviewKpis.respondedOf', { responded: kpis.respondedReviews, total: kpis.totalReviews })}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/80">
                    <div
                      className="h-full rounded-full bg-brand transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(0, kpis.responseRatePercentage))}%` }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <p className="my-3 text-2xl font-extrabold tracking-tight text-muted">
                    {noDataLabel}
                  </p>
                  <p className="text-xs leading-5 text-muted">
                    {t('reviewKpis.noResponses')}
                  </p>
                </>
              )}
            </article>
          </div>

          {/* Distribución por estrellas + desglose por experiencia */}
          <div className="grid gap-5 xl:grid-cols-12">
            <div
              data-testid="kpi-star-distribution"
              className={`rounded-xl border border-black/10 bg-canvas p-4 sm:p-5 ${
                showBreakdownPanel ? 'xl:col-span-7' : 'xl:col-span-12'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-ink">{t('reviewKpis.distribution')}</h4>
                  <p className="mt-0.5 text-xs text-muted">
                    {t('reviewKpis.distributionText')}
                  </p>
                </div>
                {kpis.hasData && (
                  <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-muted ring-1 ring-black/10">
                    {t('reviewKpis.ratings', { count: kpis.totalReviews })}
                  </span>
                )}
              </div>

              {kpis.hasData ? (
                <ul className="mt-4 space-y-3" aria-label={t('reviewKpis.distributionLabel')}>
                  {kpis.starDistribution.map((row) => (
                    <li
                      key={row.stars}
                      data-testid={`star-row-${row.stars}`}
                      className="grid grid-cols-[54px_minmax(0,1fr)_88px] items-center gap-3 text-xs"
                    >
                      <span className="flex items-center gap-1 font-bold text-ink tabular-nums">
                        {row.stars}
                        <StarIcon className="h-3.5 w-3.5 text-amber-500" />
                      </span>

                      <div
                        role="progressbar"
                        aria-label={t('reviewKpis.starRow', { stars: row.stars, count: row.count, percentage: row.percentage })}
                        aria-valuenow={row.percentage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-3 w-full overflow-hidden rounded-full bg-mist"
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${getBarColorClass(row.stars)}`}
                          style={{
                            width: row.count > 0 ? `${Math.max(4, row.percentage)}%` : '0%',
                          }}
                        />
                      </div>

                      <span className="text-right font-semibold text-muted tabular-nums">
                        <strong className="text-ink">{row.count}</strong> · {row.percentage.toFixed(0)}%
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div
                  data-testid="review-kpis-empty-state"
                  className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-black/15 bg-white px-5 py-8 text-center"
                >
                  <span
                    className="grid h-11 w-11 place-items-center rounded-full bg-info-soft text-brand"
                    aria-hidden="true"
                  >
                    <StarIcon filled={false} className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-base font-extrabold text-ink">{noDataLabel}</p>
                  <p className="mt-1 max-w-md text-xs leading-5 text-muted">
                    {t('reviewKpis.emptyBefore')}{' '}
                    <span className="font-semibold text-ink">{activeExperienceLabel.toLowerCase()}</span>{' '}
                    {t('reviewKpis.emptyAfter')}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-4 rounded-full border border-brand/30 bg-info-soft px-4 py-1.5 text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
                    >
                      {t('reviewKpis.viewAllHistory')}
                    </button>
                  )}
                </div>
              )}
            </div>

            {showBreakdownPanel && (
              <div
                data-testid="kpi-experience-breakdown"
                className="rounded-xl border border-black/10 bg-canvas p-4 sm:p-5 xl:col-span-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-ink">{t('reviewKpis.byExperience')}</h4>
                    <p className="mt-0.5 text-xs text-muted">
                      {t('reviewKpis.byExperienceText')}
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-muted ring-1 ring-black/10">
                    {kpis.byExperience.length}
                  </span>
                </div>

                <ul className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
                  {kpis.byExperience.map((item) => (
                    <li key={item.experienceId}>
                      <button
                        type="button"
                        onClick={() => handleExperienceChange(item.experienceId)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-left transition hover:border-brand hover:bg-info-soft/40"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-ink">
                            {item.experienceTitle}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted">
                            {item.hasData
                              ? t('common.reviews', { count: item.totalReviews })
                              : noDataLabel}
                          </p>
                        </div>
                        {item.hasData && item.averageRating !== null ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-info-soft px-2.5 py-1 text-xs font-bold text-brand tabular-nums">
                            {formatAverage(item.averageRating)}
                            <StarIcon className="h-3.5 w-3.5 text-amber-500" />
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-canvas px-2.5 py-1 text-[11px] font-semibold text-muted ring-1 ring-black/10">
                            {noDataLabel}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
