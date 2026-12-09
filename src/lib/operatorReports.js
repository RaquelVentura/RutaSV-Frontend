import api from '../config/axios.js'
import i18n from '../i18n/index.js'

/**
 * Normaliza los datos de reservas/reportes (compatible con la estructura de HU-20)
 * para alimentar tanto los reportes tabulares como los gráficos de afluencia de HU-22.
 */
export function normalizeAttendanceReport(rawData) {
  if (!rawData) {
    return {
      byDate: [],
      byExperience: [],
      peakDates: [],
      totalReservations: 0,
      totalVisitors: 0,
    }
  }

  const byDate = Array.isArray(rawData.byDate)
    ? rawData.byDate.map((item) => ({
        date: item.date || item.label || '',
        label: item.label || item.date || '',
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

  return {
    byDate,
    byExperience,
    peakDates,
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
  return normalizeAttendanceReport(response.data)
}