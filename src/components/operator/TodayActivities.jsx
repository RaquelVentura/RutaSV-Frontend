import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import LoadingIndicator from '../feedback/LoadingIndicator.jsx'
import Icon from '../ui/Icon.jsx'
import { currentLocale } from '../../i18n/index.js'
import { getMyAvailabilities } from '../../lib/bookingApi.js'
import { toIsoDate } from '../../lib/availability.js'

const byTime = (a, b) => String(a.startTime).localeCompare(String(b.startTime))
const shortTime = (value) => String(value ?? '').slice(0, 5)

// Resumen de las salidas programadas para hoy (cupos del operador que no están cancelados).
function TodayActivities() {
  const { t } = useTranslation()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const today = toIsoDate(new Date())
  const rawDate = new Intl.DateTimeFormat(currentLocale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(),
  )
  const dateLabel = rawDate.charAt(0).toUpperCase() + rawDate.slice(1)

  useEffect(() => {
    let cancelled = false
    getMyAvailabilities({ fromDate: today, toDate: today })
      .then((items) => {
        if (cancelled) return
        setSessions(items.filter((item) => item.date === today && item.status !== 'CANCELADA').sort(byTime))
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [today])

  const travelers = sessions.reduce((sum, item) => sum + Number(item.reservedCapacity ?? 0), 0)

  return (
    <section aria-labelledby="today-activities-title" className="rounded-2xl border border-mist bg-surface p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="today-activities-title" className="text-lg font-bold text-ink">
            {t('todayActivities.title')}
          </h2>
          <p className="mt-1 text-sm text-muted">{dateLabel}</p>
        </div>
        {sessions.length > 0 && (
          <p className="rounded-lg bg-info-soft px-2.5 py-1 text-xs font-semibold text-brand">
            {t('todayActivities.summary', { count: sessions.length, travelers })}
          </p>
        )}
      </div>

      <div className="mt-5 border-t border-mist pt-5">
        {loading ? (
          <LoadingIndicator label={t('todayActivities.loading')} />
        ) : sessions.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-canvas text-muted" aria-hidden="true">
              <Icon name="calendar" className="h-7 w-7" />
            </span>
            <p className="text-sm text-muted">{failed ? t('todayActivities.loadError') : t('todayActivities.empty')}</p>
            {!failed && (
              <Link to="/operador/cupos" className="text-sm font-semibold text-brand hover:text-brand-dark">
                {t('todayActivities.schedule')}
              </Link>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-mist">
            {sessions.map((session) => (
              <li key={session.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                <span className="w-24 shrink-0 text-sm font-bold text-brand">
                  {shortTime(session.startTime)}
                  {session.endTime ? ` – ${shortTime(session.endTime)}` : ''}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold text-ink">{session.experienceTitle}</span>
                <span className="text-xs font-semibold text-muted">
                  {t('todayActivities.spots', {
                    reserved: session.reservedCapacity ?? 0,
                    total: session.totalCapacity ?? 0,
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export default TodayActivities
