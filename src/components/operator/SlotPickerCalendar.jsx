import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { currentLocale } from '../../i18n/index.js'
import { getMonthDays, toIsoDate } from '../../lib/availability.js'
import useMonthView from '../../lib/useMonthView.js'

const navButton =
  'grid size-9 place-items-center rounded-xl border border-mist text-lg text-muted transition hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand'

// Calendario del mes para elegir varios días. Cada día con sesiones muestra
// «reservados/cupos»; los días pasados no se pueden elegir.
function SlotPickerCalendar({ sessions, selectedDates, onToggle, today }) {
  const { t } = useTranslation()
  const now = new Date(`${today}T00:00:00`)
  const { view, monthLabel, move, goToday } = useMonthView({ year: now.getFullYear(), month: now.getMonth() })
  const weekdays = t('slotCalendar.weekdays').split(',')
  const dayFormatter = new Intl.DateTimeFormat(currentLocale(), { weekday: 'long', day: 'numeric', month: 'long' })

  const byDate = useMemo(() => {
    const map = new Map()
    for (const slot of sessions) {
      if (slot.status === 'CANCELADA') continue
      const iso = String(slot.date).slice(0, 10)
      const day = map.get(iso) ?? { reserved: 0, capacity: 0 }
      day.reserved += Number(slot.reservedCapacity ?? 0)
      day.capacity += Number(slot.totalCapacity ?? 0)
      map.set(iso, day)
    }
    return map
  }, [sessions])

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-ink" aria-live="polite">
          {monthLabel}
        </h2>
        <div className="flex items-center gap-2">
          <button type="button" onClick={goToday} className="mr-1 text-sm font-semibold text-brand hover:underline">
            {t('common.today')}
          </button>
          <button type="button" onClick={() => move(-1)} aria-label={t('common.previous')} className={navButton}>
            ‹
          </button>
          <button type="button" onClick={() => move(1)} aria-label={t('common.next')} className={navButton}>
            ›
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-muted">
        {weekdays.map((day, index) => (
          <span key={`${day}-${index}`}>{day}</span>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-7 gap-1.5">
        {getMonthDays(view.year, view.month).map((date, index) => {
          if (!date) return <span key={`vacio-${index}`} />
          const iso = toIsoDate(date)
          const past = iso < today
          const selected = selectedDates.includes(iso)
          const day = byDate.get(iso)
          const full = day && day.capacity > 0 && day.reserved >= day.capacity
          const status = day
            ? t('availabilityPage.dayStatus', { reserved: day.reserved, capacity: day.capacity })
            : t('availabilityPage.dayFree')

          return (
            <button
              key={iso}
              type="button"
              disabled={past}
              onClick={() => onToggle(iso)}
              aria-pressed={selected}
              aria-label={`${dayFormatter.format(date)}, ${status}`}
              className={`flex h-14 flex-col items-center justify-center rounded-xl border text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed sm:h-16 ${
                selected
                  ? 'border-brand bg-brand font-bold text-white shadow-sm'
                  : past
                    ? 'border-transparent bg-canvas/60 text-muted/70'
                    : full
                      ? 'border-danger/30 bg-danger-soft font-semibold text-ink hover:border-danger'
                      : day
                        ? 'border-amber-200 bg-amber-50 font-semibold text-ink hover:border-pending'
                        : 'border-mist bg-surface text-ink hover:border-brand hover:bg-info-soft'
              } ${iso === today && !selected ? 'ring-2 ring-brand ring-offset-1' : ''}`}
            >
              <span>{date.getDate()}</span>
              {day && (
                <span
                  className={`mt-0.5 text-[11px] font-semibold ${
                    selected ? 'text-white' : past ? 'text-muted/80' : full ? 'text-danger' : 'text-pending'
                  }`}
                >
                  {day.reserved}/{day.capacity}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded border border-mist bg-surface" /> {t('availabilityPage.legendFree')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded border border-amber-200 bg-amber-50" /> {t('availabilityPage.legendSession')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded border border-danger/30 bg-danger-soft" /> {t('availabilityPage.legendFull')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-brand" /> {t('availabilityPage.legendSelected')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded ring-2 ring-brand" /> {t('common.today')}
        </li>
      </ul>
    </div>
  )
}

export default SlotPickerCalendar
