import { useState } from 'react'
import { getMonthDays, startOfDay, toIsoDate } from '../../lib/availability.js'

const weekdays = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const monthFormatter = new Intl.DateTimeFormat('es-SV', { month: 'long', year: 'numeric' })

// Calendario mensual con los días que tienen sesiones abiertas (cupos reales de la API).
// Los días con cupos se pueden elegir; el resto se ve apagado.
function SlotCalendar({ spotsByDate, selectedDate, onSelect, today = new Date() }) {
  const base = selectedDate ? new Date(`${selectedDate}T00:00:00`) : today
  const [view, setView] = useState({ year: base.getFullYear(), month: base.getMonth() })
  const cells = getMonthDays(view.year, view.month)
  const current = startOfDay(today)
  const rawMonth = monthFormatter.format(new Date(view.year, view.month, 1))
  const monthLabel = rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1)
  const isCurrentMonth = view.year === current.getFullYear() && view.month === current.getMonth()

  function move(delta) {
    const next = new Date(view.year, view.month + delta, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-ink" aria-live="polite">
          {monthLabel}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => move(-1)}
            disabled={isCurrentMonth}
            aria-label="Mes anterior"
            className="grid h-8 w-8 place-items-center rounded-full text-ink hover:bg-canvas disabled:opacity-30"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Mes siguiente"
            className="grid h-8 w-8 place-items-center rounded-full text-ink hover:bg-canvas"
          >
            ›
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted">
        {weekdays.map((day, index) => (
          <span key={`${day}-${index}`}>{day}</span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell, index) => {
          if (!cell) return <span key={`empty-${index}`} />
          const iso = toIsoDate(cell)
          const spots = spotsByDate[iso] ?? 0
          const open = spots > 0 && startOfDay(cell) >= current
          const selected = iso === selectedDate
          return (
            <button
              key={iso}
              type="button"
              disabled={!open}
              onClick={() => onSelect(iso)}
              aria-pressed={selected}
              aria-label={open ? `${cell.getDate()}: ${spots} ${spots === 1 ? 'cupo' : 'cupos'}` : `${cell.getDate()}: sin cupos`}
              className={`grid h-9 place-items-center rounded-lg text-xs font-semibold transition ${
                selected
                  ? 'bg-brand text-white'
                  : open
                    ? 'bg-success-soft text-success hover:ring-2 hover:ring-brand'
                    : 'text-muted/40'
              }`}
            >
              {cell.getDate()}
            </button>
          )
        })}
      </div>

      <p className="mt-3 flex items-center gap-2 text-[11px] text-muted">
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded bg-success-soft ring-1 ring-success/40" />
        Días con cupos disponibles
      </p>
    </div>
  )
}

export default SlotCalendar
