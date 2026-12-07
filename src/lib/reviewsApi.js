import api from '../config/axios.js'

export const noDataLabel = 'Sin datos'

export const reviewKpiPeriods = [
  { value: 'all', label: 'Todo el historial' },
  { value: '7d', label: 'Últimos 7 días' },
  { value: '30d', label: 'Últimos 30 días' },
  { value: '90d', label: 'Últimos 3 meses' },
  { value: '1y', label: 'Último año' },
  { value: 'custom', label: 'Rango personalizado' },
]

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
          experienceTitle: item?.experienceTitle ?? 'Experiencia',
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
