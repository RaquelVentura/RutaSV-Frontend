import api from '../config/axios.js'
import i18n, { currentLocale } from '../i18n/index.js'

function parseIso(iso) {
  const [year, month, day] = String(iso).slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

// Etiqueta de un día, semana (que empieza ese día) o mes en el idioma activo.
function periodLabel(iso, granularity) {
  const date = parseIso(iso)
  if (Number.isNaN(date.getTime())) return String(iso)
  if (granularity === 'month') {
    return date.toLocaleDateString(currentLocale(), { month: 'short', year: 'numeric' })
  }
  const day = date.toLocaleDateString(currentLocale(), { day: 'numeric', month: 'short' })
  return granularity === 'week' ? i18n.t('attendance.weekOf', { date: day }) : day
}

const weekdayName = (day) =>
  new Date(2026, 0, 4 + Number(day)).toLocaleDateString(currentLocale(), { weekday: 'long' })

/**
 * Normaliza los datos de reservas/reportes (compatible con la estructura de HU-20)
 * para alimentar tanto los reportes tabulares como los gráficos de afluencia de HU-22.
 */
export function normalizeAttendanceReport(rawData, granularity = 'day') {
  if (!rawData) {
    return {
      byDate: [],
      byExperience: [],
      peakDates: [],
      busiestDates: [],
      busiestWeekday: '',
      totalReservations: 0,
      totalVisitors: 0,
    }
  }

  const byDate = Array.isArray(rawData.byDate)
    ? rawData.byDate.map((item) => ({
        date: item.date || item.label || '',
        label: item.label || (item.date ? periodLabel(item.date, granularity) : ''),
        reservations: Number(item.reservations ?? item.count ?? 0),
        visitors: Number(item.visitors ?? item.guests ?? 0),
      }))
    : []

  const byExperience = Array.isArray(rawData.byExperience)
    ? rawData.byExperience.map((item) => ({
        id: item.id || item.name,
        name: item.name || item.experienceName || i18n.t('reports.unnamedExperience'),
        reservations: Number(item.reservations ?? item.count ?? 0),
        visitors: Number(item.visitors ?? item.guests ?? 0),
      }))
    : []

  const maxVisitors = byDate.reduce((max, item) => Math.max(max, item.visitors), 0)
  const peakDates =
    maxVisitors > 0
      ? byDate.filter((item) => item.visitors === maxVisitors).map((item) => item.label)
      : []

  const totalReservations = byDate.reduce((sum, item) => sum + item.reservations, 0)
  const totalVisitors = byDate.reduce((sum, item) => sum + item.visitors, 0)

  // Días exactos más concurridos (el backend los envía en topDates).
  const busiestDates = Array.isArray(rawData.topDates)
    ? rawData.topDates.slice(0, 3).map((item) => periodLabel(item.date, 'day'))
    : peakDates

  const weekdays = Array.isArray(rawData.byWeekday) ? rawData.byWeekday : []
  const topWeekday = weekdays.reduce((best, item) => (Number(item.visitors) > Number(best?.visitors ?? 0) ? item : best), null)
  const busiestWeekday = topWeekday ? weekdayName(topWeekday.dayOfWeek) : ''

  return {
    byDate,
    byExperience,
    peakDates,
    busiestDates,
    busiestWeekday,
    totalReservations,
    totalVisitors,
  }
}

/**
 * Obtiene los datos de afluencia del operador desde el backend (.NET).
 * @param {{ granularity: 'day' | 'week' | 'month', period: string }} params
 */
export async function getOperatorAttendanceReport({ granularity = 'day', period = '30d' } = {}) {
  const response = await api.get('/operators/reports/attendance', {
    params: { granularity, period },
  })
  return normalizeAttendanceReport(response.data, granularity)
}