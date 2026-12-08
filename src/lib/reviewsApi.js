import api from '../config/axios.js'
import i18n from '../i18n/index.js'

// Texto en español; en pantalla se usa t('common.noData').
export const noDataLabel = 'Sin datos'

// `label` se lee en el idioma activo.
export const reviewKpiPeriods = ['all', '7d', '30d', '90d', '1y', 'custom'].map((value) => ({
  value,
  get label() {
    return i18n.t(`reviewPeriods.${value}`)
  },
}))

function cleanParams(params = {}) {
  const clean = {}
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      clean[key] = value
    }
  }
  return clean
}

function buildEmptyDistribution() {
  return [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: 0,
    percentage: 0,
  }))
}

/**
 * Normaliza la respuesta de KPIs de calificaciones y reseñas del operador.
 * Garantiza que sin reseñas (`totalReviews === 0`) `hasData` sea `false`
 * y `averageRating` sea `null` (nunca 0), cumpliendo el criterio de aceptación <<Sin datos>>.
 */
export function normalizeOperatorReviewKpis(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      hasData: false,
      averageRating: null,
      totalReviews: 0,
      respondedReviews: 0,
      responseRatePercentage: null,
      period: 'all',
      fromUtc: null,
      toUtc: null,
      experienceId: null,
      experienceTitle: null,
      starDistribution: buildEmptyDistribution(),
      byExperience: [],
    }
  }

  const totalReviews = Number(raw.totalReviews ?? 0)
  const hasData = Boolean(raw.hasData ?? totalReviews > 0) && totalReviews > 0

  const rawAverage = raw.averageRating
  const averageRating =
    hasData && rawAverage !== null && rawAverage !== undefined && Number.isFinite(Number(rawAverage))
      ? Number(rawAverage)
      : null

  const respondedReviews = hasData ? Number(raw.respondedReviews ?? 0) : 0
  const rawResponseRate = raw.responseRatePercentage
  const responseRatePercentage =
    hasData && rawResponseRate !== null && rawResponseRate !== undefined && Number.isFinite(Number(rawResponseRate))
      ? Number(rawResponseRate)
      : hasData && totalReviews > 0
        ? Math.round((respondedReviews / totalReviews) * 1000) / 10
        : null

  const rawDistMap = new Map()
  if (Array.isArray(raw.starDistribution)) {
    for (const item of raw.starDistribution) {
      const stars = Number(item?.stars)
      if (stars >= 1 && stars <= 5) {
        rawDistMap.set(stars, {
          stars,
          count: Number(item?.count ?? 0),
          percentage: Number(item?.percentage ?? 0),
        })
      }
    }
  }

  const starDistribution = [5, 4, 3, 2, 1].map((stars) => {
    const entry = rawDistMap.get(stars)
    if (!entry) return { stars, count: 0, percentage: 0 }
    return {
      stars,
      count: entry.count,
      percentage: hasData ? entry.percentage : 0,
    }
  })

  const byExperience = Array.isArray(raw.byExperience)
    ? raw.byExperience.map((item) => {
        const expTotal = Number(item?.totalReviews ?? 0)
        const expHasData = Boolean(item?.hasData ?? expTotal > 0) && expTotal > 0
        const expAvg =
          expHasData && item?.averageRating !== null && item?.averageRating !== undefined
            ? Number(item.averageRating)
            : null

        return {
          experienceId: item?.experienceId ?? '',
          experienceTitle: item?.experienceTitle ?? i18n.t('common.experience'),
          totalReviews: expTotal,
          averageRating: expAvg,
          hasData: expHasData,
        }
      })
    : []

  return {
    hasData,
    averageRating,
    totalReviews,
    respondedReviews,
    responseRatePercentage,
    period: raw.period ?? 'all',
    fromUtc: raw.fromUtc ?? null,
    toUtc: raw.toUtc ?? null,
    experienceId: raw.experienceId ?? null,
    experienceTitle: raw.experienceTitle ?? null,
    starDistribution,
    byExperience,
  }
}

export async function getOperatorReviewKpis({
  experienceId = '',
  period = 'all',
  from = '',
  to = '',
} = {}) {
  const params = cleanParams({
    experienceId,
    period,
    from: period === 'custom' ? from : undefined,
    to: period === 'custom' ? to : undefined,
  })
  const { data } = await api.get('/operator/kpis/reviews', { params })
  return normalizeOperatorReviewKpis(data)
}

export async function getOperatorReviews({
  pageNumber = 1,
  pageSize = 20,
  experienceId = '',
  rating = '',
  period = 'all',
  from = '',
  to = '',
} = {}) {
  const params = cleanParams({
    pageNumber,
    pageSize,
    experienceId,
    rating,
    period,
    from: period === 'custom' ? from : undefined,
    to: period === 'custom' ? to : undefined,
  })
  const { data } = await api.get('/reviews/operator', { params })
  return data
}

export async function replyToOperatorReview(reviewId, reply) {
  const { data } = await api.post(`/reviews/${reviewId}/reply`, { reply })
  return data
}

export async function getExperienceReviews(experienceId, { pageNumber = 1, pageSize = 10 } = {}) {
  const { data } = await api.get(`/experiences/${experienceId}/reviews`, {
    params: cleanParams({ pageNumber, pageSize }),
  })
  return data
}

export async function getMyReviews() {
  const { data } = await api.get('/reviews/my')
  return Array.isArray(data) ? data : []
}

export async function createReservationReview(reservationId, payload) {
  const { data } = await api.post(`/reservations/${reservationId}/reviews`, payload)
  return data
}

/**
 * Determina si la fecha/hora de fin de una reserva ya pasó (hora de El Salvador, UTC-6).
 * Si la reserva tiene `endTime` válido mayor que `startTime`, usa `endTime`;
 * de lo contrario asume una duración por defecto de 2 horas desde `startTime`.
 */
export function hasReservationSessionEnded(reservation, now = new Date()) {
  if (!reservation?.activityDate || !reservation?.startTime) return false

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(reservation.activityDate).trim())
  const startMatch = /^(\d{1,2}):(\d{2})/.exec(String(reservation.startTime).trim())
  if (!dateMatch || !startMatch) return false

  const year = Number(dateMatch[1])
  const month = Number(dateMatch[2])
  const day = Number(dateMatch[3])
  const startHours = Number(startMatch[1])
  const startMinutes = Number(startMatch[2])

  let endHours = startHours
  let endMinutes = startMinutes
  let addDefaultMinutes = 120

  const endMatch = reservation.endTime
    ? /^(\d{1,2}):(\d{2})/.exec(String(reservation.endTime).trim())
    : null

  if (endMatch) {
    const parsedEndH = Number(endMatch[1])
    const parsedEndM = Number(endMatch[2])
    if (parsedEndH * 60 + parsedEndM > startHours * 60 + startMinutes) {
      endHours = parsedEndH
      endMinutes = parsedEndM
      addDefaultMinutes = 0
    }
  }

  // Hora de El Salvador es UTC-6 fijo (sin horario de verano): hora UTC = hora local + 6 h.
  const endUtcMs =
    Date.UTC(year, month - 1, day, endHours + 6, endMinutes) + addDefaultMinutes * 60 * 1000

  return now.getTime() >= endUtcMs
}
