import { getMyReservations } from './bookingApi.js'

// Estados que ya no ocupan el horario del visitante.
const inactiveStatuses = new Set(['CANCELADA', 'RECHAZADA', 'COMPLETADA'])
const pageSize = 100
const maxPages = 5

function toMinutes(time) {
  const [hours, minutes] = String(time ?? '').split(':').map(Number)
  if (Number.isNaN(hours)) return null
  return hours * 60 + (Number.isNaN(minutes) ? 0 : minutes)
}

// Rango [inicio, fin) en minutos; sin hora de fin se toma como un instante.
function toRange(startTime, endTime) {
  const start = toMinutes(startTime)
  if (start === null) return null
  const end = toMinutes(endTime)
  return { start, end: end !== null && end > start ? end : start + 1 }
}

// Reservas activas del visitante que se cruzan con la fecha y hora de `availability`.
export function findOverlappingReservations(reservations, availability) {
  const date = String(availability?.date ?? '').slice(0, 10)
  const target = toRange(availability?.startTime, availability?.endTime)
  if (!date || !target) return []

  return reservations.filter((reservation) => {
    if (inactiveStatuses.has(reservation.status)) return false
    if (String(reservation.activityDate ?? '').slice(0, 10) !== date) return false
    const range = toRange(reservation.startTime, reservation.endTime)
    return range !== null && range.start < target.end && target.start < range.end
  })
}

// Busca entre todas las reservas del visitante. Es solo una advertencia:
// si la consulta falla, se devuelve una lista vacía y la reserva sigue su curso.
export async function loadOverlappingReservations(availability) {
  try {
    const all = []
    for (let pageNumber = 1; pageNumber <= maxPages; pageNumber += 1) {
      const response = await getMyReservations({ pageNumber, pageSize })
      const items = response?.data ?? []
      all.push(...items)
      if (items.length < pageSize || pageNumber >= (response?.totalPages ?? 1)) break
    }
    return findOverlappingReservations(all, availability)
  } catch {
    return []
  }
}
