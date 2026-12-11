import api from '../config/axios.js'

// Filas de descubrimiento del inicio.
const asList = (data) => (Array.isArray(data) ? data : [])

export async function getUpcomingExperiences({ from, to, limit = 10 } = {}) {
  const params = { limit }
  if (from) params.from = from
  if (to) params.to = to
  const { data } = await api.get('/discover/upcoming', { params })
  return asList(data)
}

export async function getLastSpots({ days = 14, maxSpots = 5, limit = 10 } = {}) {
  const { data } = await api.get('/discover/last-spots', { params: { days, maxSpots, limit } })
  return asList(data)
}

// Experiencias cuya primera salida es dentro de 8 a 30 días.
export async function getComingSoonExperiences({ limit = 10 } = {}) {
  const { data } = await api.get('/discover/coming-soon', { params: { limit } })
  return asList(data)
}

export async function getFamilyExperiences({ limit = 10 } = {}) {
  const { data } = await api.get('/discover/families', { params: { limit } })
  return asList(data)
}
