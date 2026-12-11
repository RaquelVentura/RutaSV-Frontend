import { getMyFavorites } from '../../lib/bookingApi.js'
import { getPublicExperiences } from '../../lib/catalogApi.js'
import { categorySlug } from '../../lib/categorySlug.js'
import {
  getFamilyExperiences,
  getLastSpots,
  getComingSoonExperiences,
  getUpcomingExperiences,
} from '../../lib/discoverApi.js'
import { categories as homeCategories } from '../../data/home.js'

export const rowSize = 10
export const shortTripMinutes = 180

const byRating = (a, b) => Number(b.averageRating ?? 0) - Number(a.averageRating ?? 0)

// Una fila que falla no debe tumbar el resto del inicio.
const safe = (promise) => promise.catch(() => [])
const catalog = (params) =>
  getPublicExperiences({ pageNumber: 1, pageSize: rowSize, ...params }).then((res) => res?.data ?? [])

// Todas las consultas del inicio en paralelo. «pool» es el catálogo completo
// (hasta 100) del que salen categorías, destinos, cercanía y recomendaciones.
export function loadHomeData(isAuthenticated) {
  return Promise.all([
    safe(getPublicExperiences({ pageNumber: 1, pageSize: 100 }).then((res) => res?.data ?? [])),
    safe(catalog({ sortBy: 'rating', minRating: 1 })),
    safe(catalog({ sortBy: 'recent' })),
    safe(catalog({ sortBy: 'price_asc' })),
    safe(catalog({ sortBy: 'rating', maxDurationMinutes: shortTripMinutes })),
    safe(getUpcomingExperiences({ limit: rowSize })),
    safe(getLastSpots({ limit: rowSize })),
    safe(getComingSoonExperiences({ limit: rowSize })),
    safe(getFamilyExperiences({ limit: rowSize })),
    isAuthenticated ? safe(getMyFavorites()) : Promise.resolve([]),
  ]).then(([pool, rated, recent, affordable, short, upcoming, lastSpots, comingSoon, families, favorites]) => ({
    pool,
    rated,
    recent,
    affordable,
    short,
    upcoming,
    lastSpots,
    comingSoon,
    families,
    favorites,
  }))
}

// «Porque te gustó…»: la categoría más repetida entre tus favoritos y otras
// experiencias de esa categoría que aún no guardaste.
export function becauseYouLiked(favorites, pool) {
  const liked = favorites.map((favorite) => favorite.experience).filter(Boolean)
  if (liked.length === 0) return null

  const counts = new Map()
  for (const experience of liked) {
    for (const category of experience.categories ?? []) {
      counts.set(category.id, (counts.get(category.id) ?? 0) + 1)
    }
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1])
  const likedIds = new Set(liked.map((experience) => experience.id))

  for (const [categoryId] of ranked) {
    const experiences = pool
      .filter((exp) => !likedIds.has(exp.id) && (exp.categories ?? []).some((c) => c.id === categoryId))
      .sort(byRating)
      .slice(0, rowSize)
    if (experiences.length === 0) continue
    const source = liked.find((exp) => (exp.categories ?? []).some((c) => c.id === categoryId))
    const category = source.categories.find((c) => c.id === categoryId)
    return { experiences, sourceTitle: source.title, categorySlug: categorySlug(category.name) }
  }
  return null
}

// Una fila por categoría de la portada, las dos con más experiencias.
export function categoryRows(pool, limit = 2) {
  return homeCategories
    .map(({ id, slugs }) => ({
      id,
      slugs,
      experiences: pool
        .filter((exp) => (exp.categories ?? []).some((c) => slugs.includes(categorySlug(c.name))))
        .sort(byRating)
        .slice(0, rowSize),
    }))
    .filter((row) => row.experiences.length > 0)
    .sort((a, b) => b.experiences.length - a.experiences.length)
    .slice(0, limit)
}

// Departamentos con experiencias publicadas, de más a menos.
export function destinationsFrom(pool, limit = 3) {
  const groups = new Map()
  for (const exp of pool) {
    if (!exp.departmentId) continue
    const group = groups.get(exp.departmentId) ?? { id: exp.departmentId, name: exp.departmentName, experiences: [] }
    group.experiences.push(exp)
    groups.set(exp.departmentId, group)
  }
  return [...groups.values()]
    .sort((a, b) => b.experiences.length - a.experiences.length)
    .slice(0, limit)
    .map((group) => {
      const withCover = [...group.experiences].sort(byRating).find((exp) => exp.coverImageUrl)
      return { id: group.id, name: group.name, count: group.experiences.length, image: withCover?.coverImageUrl ?? null }
    })
}
