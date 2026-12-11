import { getMyAvailabilities, getOperatorReservations } from './bookingApi.js'
import { toIsoDate } from './availability.js'

const maxPages = 10

// Todas las reservas del operador (la API entrega como máximo 100 por página).
async function loadAllReservations() {
  const items = []
  for (let page = 1; page <= maxPages; page += 1) {
    const response = await getOperatorReservations({ pageNumber: page, pageSize: 100 })
    items.push(...(response?.data ?? []))
    if (page >= Number(response?.totalPages ?? 1)) break
  }
  return items
}

export function loadOperatorDashboard() {
  return Promise.all([loadAllReservations(), getMyAvailabilities()]).then(([reservations, availabilities]) => ({
    reservations,
    availabilities,
  }))
}

const pendingStatuses = ['PENDIENTE', 'PENDIENTE_DECISION']
const paidStatuses = ['CONFIRMADA', 'COMPLETADA']
const canceledStatuses = ['CANCELADA', 'RECHAZADA']

// Fecha local (AAAA-MM-DD) en que se registró la reserva.
const createdDay = (reservation) => (reservation.createdAt ? toIsoDate(new Date(reservation.createdAt)) : '')

// Convierte las reservas de la API al formato de lib/operatorMetrics.js
// (isoDate = día en que se registró; los estados se comparan en español).
export function toMetricReservations(reservations) {
  return reservations.map((reservation) => ({
    isoDate: createdDay(reservation),
    status: canceledStatuses.includes(reservation.status) ? 'Cancelada' : reservation.status,
    guests: Number(reservation.peopleCount ?? 0),
    experienceId: reservation.experienceId,
  }))
}

export function reservationSummary(reservations) {
  const count = (statuses) => reservations.filter((item) => statuses.includes(item.status)).length
  const paid = reservations.filter((item) => paidStatuses.includes(item.status))
  return {
    total: reservations.length,
    confirmed: count(paidStatuses),
    pending: count(pendingStatuses),
    canceled: count(canceledStatuses),
    revenue: paid.reduce((sum, item) => sum + Number(item.total ?? 0), 0),
    travelers: paid.reduce((sum, item) => sum + Number(item.peopleCount ?? 0), 0),
  }
}

// Ingresos confirmados por día en que se registró la reserva.
export function revenueByCreatedDay(reservations, days) {
  return days.map((day) => ({
    label: day.label,
    value: reservations
      .filter((item) => paidStatuses.includes(item.status) && createdDay(item) === day.iso)
      .reduce((sum, item) => sum + Number(item.total ?? 0), 0),
  }))
}

// Cupos de hoy en adelante, en el formato de CuposCalendar y de occupancy().
export function availabilityRows(availabilities, today = toIsoDate(new Date())) {
  return availabilities
    .filter((slot) => slot.status !== 'CANCELADA' && String(slot.date).slice(0, 10) >= today)
    .map((slot) => ({
      id: slot.id,
      date: String(slot.date).slice(0, 10),
      time: slot.startTime,
      experienceId: slot.experienceId,
      available: Number(slot.availableSpots ?? 0),
      capacity: Number(slot.totalCapacity ?? 0),
    }))
}

// Próximas visitas (no canceladas), de la más cercana a la más lejana.
export function upcomingReservations(reservations, limit = 5, today = toIsoDate(new Date())) {
  return reservations
    .filter((item) => !canceledStatuses.includes(item.status) && item.status !== 'COMPLETADA' && item.activityDate >= today)
    .sort((a, b) => `${a.activityDate} ${a.startTime}`.localeCompare(`${b.activityDate} ${b.startTime}`))
    .slice(0, limit)
}
