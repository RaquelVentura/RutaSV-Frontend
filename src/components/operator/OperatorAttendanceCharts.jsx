import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from '../../i18n/index.js'
import {
  getOperatorAttendanceReport,
  normalizeAttendanceReport,
} from '../../lib/operatorReports.js'
import { ChartCard } from './Charts.jsx'

const granularityValues = ['day', 'week', 'month']
const periodValues = ['7d', '30d', '90d', '1y']

export default function OperatorAttendanceCharts({
  initialData = null,
  fetchReport = getOperatorAttendanceReport,
}) {
  const { t } = useTranslation()
  const [granularity, setGranularity] = useState('day')
  const [period, setPeriod] = useState('30d')
  const [fetchedReport, setFetchedReport] = useState(null)
  const [loading, setLoading] = useState(!initialData)
  const [error, setError] = useState('')

  useEffect(() => {
    if (initialData) return undefined

    let active = true

    Promise.resolve().then(() => {
      if (!active) return
      setLoading(true)
      setError('')
    })

    fetchReport({ granularity, period })
      .then((data) => {
        if (!active) return
        setFetchedReport(data)
      })
      .catch(() => {
        if (!active) return
        setError(i18n.t('attendance.loadError'))
        setFetchedReport(normalizeAttendanceReport(null))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [granularity, period, initialData, fetchReport])

  const report = initialData
    ? normalizeAttendanceReport(initialData)
    : fetchedReport
  const isLoading = initialData ? false : loading

  const hasData = Boolean(
    report && (report.byDate.length > 0 || report.byExperience.length > 0),
  )
  const maxChartValue =
    report?.byDate.reduce(
      (max, item) => Math.max(max, item.reservations, item.visitors),
      0,
    ) || 1
  const maxExperienceVisitors =
    report?.byExperience.reduce(
      (max, item) => Math.max(max, item.visitors),
      0,
    ) || 1

  const granularityLabel = t(`attendance.per_${granularity}`)

  return (
    <div className="space-y-5 rounded-2xl border border-mist bg-surface p-5 shadow-sm sm:p-6">
      {/* Encabezado y controles de filtro */}
      <div className="flex flex-col gap-4 border-b border-mist pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 id="attendance-charts-heading" className="text-base font-bold text-ink">
            {t('attendance.title')}
          </h3>
          <p className="mt-1 text-xs text-muted">
            {t('attendance.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label={t('attendance.groupBy')}
            className="inline-flex rounded-xl border border-mist bg-canvas p-1"
          >
            {granularityValues.map((value) => {
              const isSelected = granularity === value
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setGranularity(value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-[#087e9a] text-white shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {t(`attendance.${value}`)}
                </button>
              )
            })}
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-muted">
            <span className="sr-only">{t('attendance.filterPeriod')}</span>
            <select
              aria-label={t('attendance.filterPeriod')}
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="rounded-xl border border-mist bg-white px-3 py-2 text-xs font-semibold text-ink outline-none transition focus:border-brand"
            >
              {periodValues.map((value) => (
                <option key={value} value={value}>
                  {t(`reviewPeriods.${value}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Estado de carga */}
      {isLoading && (
        <div
          className="flex min-h-[200px] items-center justify-center text-sm text-muted"
          role="status"
        >
          {t('attendance.loading')}
        </div>
      )}

      {/* Mensaje de error si la API aún no responde */}
      {!isLoading && error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      {/* Estado vacío */}
      {!isLoading && !hasData && (
        <div
          data-testid="attendance-empty-state"
          className="flex flex-col items-center justify-center rounded-xl border border-dashed border-mist bg-canvas px-4 py-10 text-center"
        >
          <p className="text-sm font-bold text-ink">
            {t('attendance.emptyTitle')}
          </p>
          <p className="mt-1 max-w-md text-xs text-muted">
            {t('attendance.emptyText')}
          </p>
        </div>
      )}

      {/* Gráficos de afluencia */}
      {!isLoading && hasData && (
        <div className="space-y-6">
          {/* KPIs rápidos */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-mist bg-canvas p-4">
              <p className="text-xs font-medium text-muted">{t('attendance.totalReservations')}</p>
              <p className="mt-1 text-2xl font-extrabold text-ink">{report.totalReservations}</p>
            </div>
            <div className="rounded-xl border border-mist bg-canvas p-4">
              <p className="text-xs font-medium text-muted">{t('attendance.visitors')}</p>
              <p className="mt-1 text-2xl font-extrabold text-ink">{report.totalVisitors}</p>
            </div>
            <div className="rounded-xl border border-mist bg-info-soft p-4">
              <p className="text-xs font-semibold text-brand">{t('attendance.peakDates')}</p>
              <p className="mt-1 text-sm font-bold text-ink">
                {report.busiestDates.length > 0 ? report.busiestDates.join(', ') : '—'}
              </p>
              {report.busiestWeekday && (
                <p className="mt-1 text-xs text-muted">
                  {t('attendance.busiestWeekday', { day: report.busiestWeekday })}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            {/* Gráfico 1: Reservas y visitantes por fecha */}
            <ChartCard
              title={t('attendance.chartTitle', { unit: granularityLabel })}
              subtitle={t('attendance.chartText')}
              badge={report.peakDates[0] ? t('attendance.peak', { date: report.peakDates[0] }) : undefined}
            >
              <div className="mb-3 flex items-center gap-4 text-xs text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#087e9a]" /> {t('attendance.legendReservations')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#9a641f]" /> {t('attendance.legendVisitors')}
                </span>
              </div>

              <div className="overflow-x-auto pb-1">
                <div
                  role="img"
                  aria-label={t('attendance.chartLabel')}
                  className="flex min-w-[280px] items-end gap-2.5 rounded-xl border border-mist bg-canvas px-3 pt-7 pb-3"
                >
                  {report.byDate.map((item) => {
                    const isPeak = report.peakDates.includes(item.label)
                    const reservationHeight = Math.max(
                      8,
                      Math.round((item.reservations / maxChartValue) * 110),
                    )
                    const visitorHeight = Math.max(
                      8,
                      Math.round((item.visitors / maxChartValue) * 110),
                    )

                    return (
                      <div
                        key={item.date || item.label}
                        data-peak={isPeak ? 'true' : 'false'}
                        className={`flex flex-1 flex-col items-center rounded-lg p-1.5 transition ${
                          isPeak ? 'bg-amber-50/90 ring-1 ring-amber-400/70' : ''
                        }`}
                      >
                        {isPeak && (
                          <span className="mb-1.5 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                            {t('attendance.busiest')}
                          </span>
                        )}

                        <div className="flex h-36 items-end gap-1.5">
                          <div className="flex flex-col items-center">
                            <span className="mb-1 text-[11px] font-semibold text-ink">
                              {item.reservations}
                            </span>
                            <div
                              style={{ height: `${reservationHeight}px` }}
                              className="w-4 rounded-t-md bg-[#087e9a]"
                              title={t('attendance.reservations', { count: item.reservations })}
                            />
                          </div>
                          <div className="flex flex-col items-center">
                            <span className="mb-1 text-[11px] font-semibold text-ink">
                              {item.visitors}
                            </span>
                            <div
                              style={{ height: `${visitorHeight}px` }}
                              className={`w-4 rounded-t-md ${
                                isPeak ? 'bg-[#9a641f]' : 'bg-[#64b5c8]'
                              }`}
                              title={t('attendance.visitorsCount', { count: item.visitors })}
                            />
                          </div>
                        </div>

                        <span className="mt-2 text-center text-[11px] font-medium text-muted">
                          {item.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </ChartCard>

            {/* Gráfico 2: Volumen por experiencia o instalación */}
            <ChartCard
              title={t('attendance.volumeTitle')}
              subtitle={t('attendance.volumeText')}
              badge={t('attendance.experiences', { count: report.byExperience.length })}
            >
              <ul className="space-y-3">
                {report.byExperience.map((exp) => {
                  const widthPct = Math.max(
                    6,
                    Math.round((exp.visitors / maxExperienceVisitors) * 100),
                  )
                  return (
                    <li
                      key={exp.id}
                      className="rounded-xl border border-mist bg-canvas p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-ink">{exp.name}</span>
                        <span className="font-medium text-muted">
                          {t('attendance.volumeRow', { visitors: exp.visitors, reservations: exp.reservations })}
                        </span>
                      </div>
                      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#dfe8eb]">
                        <div
                          style={{ width: `${widthPct}%` }}
                          className="h-full rounded-full bg-[#087e9a] transition-all"
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </ChartCard>
          </div>
        </div>
      )}
    </div>
  )
}
