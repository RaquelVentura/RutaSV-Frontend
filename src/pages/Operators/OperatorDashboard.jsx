//PANEL DE RESUMEN OPERADOR
import OperatorAttendanceCharts from '../../components/operator/OperatorAttendanceCharts.jsx'
import OperatorReviewKpis from '../../components/operator/OperatorReviewKpis.jsx'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import { BarChart, ChartCard, DonutChart, LineChart } from '../../components/operator/Charts.jsx'
import CuposCalendar from '../../components/operator/CuposCalendar.jsx'
import TodayActivities from '../../components/operator/TodayActivities.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { extractApiError, getMyExperiences } from '../../lib/catalogApi.js'
import {
  capitalize,
  formatCurrency,
  formatDuration,
  formatShortDate,
  formatTime,
  reservationStatusMeta,
} from '../../lib/formatters.js'
import {
  availabilityRows,
  loadOperatorDashboard,
  reservationSummary,
  revenueByCreatedDay,
  toMetricReservations,
  upcomingReservations,
} from '../../lib/operatorDashboardData.js'
import Pill from '../../components/ui/Pill.jsx'
import { currentLocale } from '../../i18n/index.js'
import {
  cancellationShare,
  dayRangeLabel,
  lastDays,
  monthlyCumulative,
  occupancy as computeOccupancy,
  reservationsByDay,
} from '../../lib/operatorMetrics.js'
import { getDisplayName } from '../../lib/userMenu.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import useApiData from '../../lib/useApiData.js'

const emptyDashboard = { reservations: [], availabilities: [] }

function OperatorDashboard() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [showStatistics, setShowStatistics] = useState(true)
  const [calendarDate, setCalendarDate] = useState('')
  const [showCalendar, setShowCalendar] = useState(false)
  const [reviewKpis, setReviewKpis] = useState(null)

  const handleReviewKpisLoaded = useCallback((loaded) => {
    setReviewKpis(loaded)
  }, [])

  const { data: experiences, error } = useApiData(
    () => getMyExperiences({ pageNumber: 1, pageSize: 100 }).then((response) => response?.data ?? []),
    [],
    { initialData: [] },
  )
  // Reservas y cupos reales del operador para estadísticas, gráficos y calendario.
  const { data: dashboard, error: dashboardError } = useApiData(loadOperatorDashboard, [], {
    initialData: emptyDashboard,
  })
  const errorMessage = error
    ? extractApiError(error, t('operatorDashboard.loadError')).message
    : dashboardError
      ? extractApiError(dashboardError, t('operatorDashboard.loadActivityError')).message
      : ''

  const { reservations, availabilities } = dashboard
  const metricReservations = toMetricReservations(reservations)
  const summary = reservationSummary(reservations)
  const slots = availabilityRows(availabilities)
  const upcoming = upcomingReservations(reservations)

  const week = lastDays(7)
  const dailyReservations = reservationsByDay(metricReservations, week)
  const weekReservations = dailyReservations.reduce((sum, day) => sum + day.value, 0)
  const dailyRevenue = revenueByCreatedDay(reservations, week)
  const weekRevenue = dailyRevenue.reduce((sum, day) => sum + day.value, 0)
  const occupancyData = computeOccupancy(slots)
  const cancellations = cancellationShare(metricReservations)
  const evolution = monthlyCumulative(metricReservations, 6)
  const monthName = new Intl.DateTimeFormat(currentLocale(), { month: 'long', year: 'numeric' }).format(new Date())

  const ratingValue =
    reviewKpis?.hasData && reviewKpis.averageRating !== null
      ? `${reviewKpis.averageRating.toFixed(1)} / 5`
      : t('common.noData')

  const ratingDetail = reviewKpis?.hasData
    ? t('operatorDashboard.travelerReviews', { count: reviewKpis.totalReviews })
    : t('operatorDashboard.noReviews')

  const stats = [
    {
      label: t('operatorDashboard.reservations'),
      value: String(summary.total),
      detail: t('operatorDashboard.reservationsDetail', summary),
    },
    {
      label: t('operatorDashboard.revenue'),
      value: formatCurrency(summary.revenue),
      detail: t('operatorDashboard.revenueDetail', { count: summary.travelers }),
    },
    {
      label: t('operatorDashboard.occupancy'),
      value: `${occupancyData.percent}%`,
      detail: t('operatorDashboard.occupancyDetail', { assigned: occupancyData.assigned, total: occupancyData.total }),
    },
    { label: t('operatorDashboard.rating'), value: ratingValue, detail: ratingDetail },
  ]

  const calendarMonth = { year: new Date().getFullYear(), month: new Date().getMonth() }
  const priceSubtitle = t('operatorDashboard.weeklyTotal', { amount: formatCurrency(weekRevenue) })

  return (
    <div className="space-y-7 lg:space-y-9">
      <PageHeader
        eyebrow={t('operatorNav.panelTitle')}
        title={t('operatorDashboard.title')}
        subtitle={t('operatorDashboard.greeting', { name: getDisplayName(user) })}
        action={
          <button
            type="button"
            aria-expanded={showStatistics}
            aria-controls="operator-statistics"
            onClick={() => setShowStatistics((visible) => !visible)}
            className="rounded-xl border border-mist bg-surface px-4 py-2.5 text-sm font-bold text-brand transition hover:border-brand hover:bg-info-soft"
          >
            {showStatistics ? t('operatorDashboard.hideStats') : t('operatorDashboard.showStats')}
          </button>
        }
      />

      {errorMessage && (
        <FloatingNotice key={errorMessage} tone="error">
          {errorMessage}
        </FloatingNotice>
      )}

      <TodayActivities />

      <section
        id="operator-statistics"
        aria-label={t('operatorDashboard.statsLabel')}
        hidden={!showStatistics}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="flex flex-col rounded-[18px] border border-mist bg-surface p-5 transition hover:-translate-y-0.5 hover:shadow-md sm:p-6"
          >
            <p className="text-sm font-medium text-muted">{stat.label}</p>
            <p className="mt-2 text-4xl font-extrabold tracking-tight text-ink">{stat.value}</p>
            <p className="mt-3 self-start rounded-lg bg-info-soft px-2.5 py-1 text-xs font-semibold leading-5 text-brand">{stat.detail}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="operator-calendar-title" className="rounded-2xl border border-mist bg-surface shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:px-6">
          <h2 id="operator-calendar-title" className="text-lg font-bold text-ink">
            <button
              type="button"
              aria-expanded={showCalendar}
              aria-controls="operator-calendar"
              onClick={() => setShowCalendar((visible) => !visible)}
              className="flex items-center gap-2 rounded-lg text-left transition hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
                className={`h-5 w-5 text-muted transition-transform ${showCalendar ? 'rotate-90' : ''}`}
              >
                <path fillRule="evenodd" d="M7.2 4.2a.75.75 0 0 1 1.06 0l5.25 5.25a.75.75 0 0 1 0 1.06L8.26 15.8a.75.75 0 1 1-1.06-1.06L11.94 10 7.2 5.26a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
              </svg>
              {t('operatorDashboard.availability')}
            </button>
          </h2>
          <Link to="/operador/cupos" className="text-sm font-semibold text-brand hover:text-brand-dark">
            {t('operatorDashboard.editSlots')}
          </Link>
        </div>
        <div id="operator-calendar" hidden={!showCalendar} className="border-t border-mist p-5 sm:p-6">
          {showCalendar && (
            <CuposCalendar
              rows={slots}
              selectedDate={calendarDate}
              onSelect={setCalendarDate}
              initialMonth={calendarMonth}
            />
          )}
        </div>
      </section>

      <section aria-labelledby="operator-charts-title" className="space-y-4">
        <h2 id="operator-charts-title" className="text-lg font-bold capitalize text-ink">
          {t('operatorDashboard.charts', { month: monthName })}
        </h2>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <ChartCard
            title={t('operatorDashboard.perDay')}
            subtitle={t('operatorDashboard.perDayText', { count: weekReservations })}
            badge={dayRangeLabel(week)}
          >
            <BarChart data={dailyReservations} label={t('operatorDashboard.perDay')} />
          </ChartCard>
          <ChartCard
            title={t('operatorDashboard.revenuePerDay')}
            subtitle={priceSubtitle}
            badge="USD"
          >
            <BarChart data={dailyRevenue} label={t('operatorDashboard.revenuePerDay')} format={(value) => `$${value}`} />
          </ChartCard>
          <ChartCard
            title={t('operatorDashboard.occupancy')}
            subtitle={t('operatorDashboard.occupancyDetail', { assigned: occupancyData.assigned, total: occupancyData.total })}
            badge={`${occupancyData.percent}%`}
          >
            <DonutChart
              percent={occupancyData.percent}
              caption={t('operatorDashboard.occupancyCaption')}
              items={[
                { label: t('operatorDashboard.assigned'), value: occupancyData.assigned, color: '#087e9a' },
                { label: t('operatorDashboard.available'), value: occupancyData.free, color: '#dfe8eb' },
              ]}
            />
          </ChartCard>
          <div className="md:col-span-2 xl:col-span-2">
            <ChartCard
              title={t('operatorDashboard.evolution')}
              subtitle={t('operatorDashboard.evolutionText')}
              badge={t('operatorDashboard.history')}
            >
              <LineChart data={evolution} label={t('operatorDashboard.evolutionLabel')} />
            </ChartCard>
          </div>
          <ChartCard
            title={t('operatorDashboard.cancelled')}
            subtitle={t('operatorDashboard.cancelledText', { canceled: cancellations.canceled, total: cancellations.total })}
            badge={`${cancellations.percent}%`}
          >
            <DonutChart
              percent={cancellations.percent}
              caption={t('operatorDashboard.cancelledCaption')}
              accent="#9a641f"
              items={[
                { label: t('operatorDashboard.cancelledItem'), value: cancellations.canceled, color: '#9a641f' },
                { label: t('operatorDashboard.keptItem'), value: cancellations.kept, color: '#dfe8eb' },
              ]}
            />
          </ChartCard>
        </div>
        <OperatorReviewKpis
          experiences={experiences}
          onKpisLoaded={handleReviewKpisLoaded}
        />
        <OperatorAttendanceCharts />
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-mist bg-surface p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-ink">{t('operatorDashboard.upcoming')}</h2>
              <p className="mt-1 text-sm text-muted">{t('operatorDashboard.upcomingText')}</p>
            </div>
            <Link to="/operador/reservas" className="text-sm font-semibold text-brand hover:text-brand-dark">
              {t('operatorDashboard.viewHistory')}
            </Link>
          </div>
          {upcoming.length > 0 ? (
            <ul className="mt-5 space-y-3">
              {upcoming.map((reservation) => {
                const meta = reservationStatusMeta[reservation.status]
                return (
                  <li key={reservation.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-mist bg-canvas p-4">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{reservation.experienceTitle}</p>
                      <p className="mt-1 text-xs text-muted">
                        {capitalize(formatShortDate(reservation.activityDate))} · {formatTime(reservation.startTime)} ·{' '}
                        {reservation.contactName} ·{' '}
                        {t('operatorDashboard.people', { count: Number(reservation.peopleCount ?? 0) })}
                      </p>
                    </div>
                    {meta && <Pill tone={meta.tone}>{meta.label}</Pill>}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mt-5 rounded-xl border border-dashed border-mist p-5 text-sm text-muted">
              {t('operatorDashboard.noReservations')}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-mist bg-surface p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-ink">{t('operatorDashboard.myExperiences')}</h2>
              <p className="mt-1 text-sm text-muted">{t('operatorDashboard.myExperiencesText')}</p>
            </div>
            <Link to="/operador/experiencias" className="text-sm font-semibold text-brand hover:text-brand-dark">
              {t('operatorDashboard.viewAll')}
            </Link>
          </div>
          {experiences.length ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {experiences.slice(0, 2).map((experience) => (
                <article
                  key={experience.id}
                  className="flex min-w-0 items-center gap-4 rounded-xl border border-mist bg-canvas p-4"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-info-soft text-brand" aria-hidden="true">
                    <Icon name="grid" className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{experience.title}</p>
                    <p className="mt-1 text-xs leading-5 text-muted">
                      {experience.municipalityName}, {experience.departmentName} ·{' '}
                      {t('operatorDashboard.perPerson', { price: formatCurrency(experience.price, experience.currency) })}
                      {experience.durationMinutes ? ` · ${formatDuration(experience.durationMinutes)}` : ''}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-dashed border-mist p-5 text-sm text-muted">
              {t('operatorDashboard.noExperiences')}
            </p>
          )}
          <Link
            to="/operador/experiencias/nueva"
            className="mt-5 flex min-h-12 items-center justify-center rounded-xl border border-mist px-4 text-sm font-semibold text-brand transition hover:border-brand hover:bg-info-soft"
          >
            {t('operatorDashboard.addExperience')}
          </Link>
        </section>
      </div>
    </div>
  )
}

export default OperatorDashboard
