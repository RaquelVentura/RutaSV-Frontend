import { toIsoDate } from './availability.js'

// Límite de fechas por tanda para no lanzar cientos de peticiones por error.
export const maxSessionsPerBatch = 120

function addDays(iso, days) {
  const date = new Date(`${iso}T00:00:00`)
  date.setDate(date.getDate() + days)
  return toIsoDate(date)
}

function hourMinute(time) {
  return String(time ?? '').slice(0, 5)
}

// Fechas a crear: las elegidas y, si se repite, las mismas cada semana hasta `repeatUntil`.
export function expandDates(selectedDates, repeatUntil) {
  const dates = new Set(selectedDates)
  if (repeatUntil) {
    for (const start of selectedDates) {
      for (let next = addDays(start, 7); next <= repeatUntil; next = addDays(next, 7)) dates.add(next)
    }
  }
  return [...dates].sort()
}

// Separa las fechas nuevas de las que ya tienen una sesión activa a la misma hora de inicio.
export function planSessions({ selectedDates, repeatUntil, startTime, existing }) {
  const taken = new Set(
    existing
      .filter((slot) => slot.status !== 'CANCELADA')
      .map((slot) => `${String(slot.date).slice(0, 10)} ${hourMinute(slot.startTime)}`),
  )
  const toCreate = []
  const skipped = []
  for (const date of expandDates(selectedDates, repeatUntil)) {
    if (taken.has(`${date} ${hourMinute(startTime)}`)) skipped.push(date)
    else toCreate.push(date)
  }
  return { toCreate, skipped }
}
