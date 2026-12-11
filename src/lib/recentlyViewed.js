// Experiencias vistas recientemente, guardadas solo en este navegador.
const storageKey = 'rutasv:recently-viewed'
const maxItems = 12

export function getRecentlyViewed() {
  try {
    const items = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(items) ? items.filter((item) => item?.id && item?.slug) : []
  } catch {
    return []
  }
}

// Guarda el resumen de una experiencia (detalle o tarjeta) al principio de la lista.
export function rememberViewed(experience) {
  if (!experience?.id || !experience?.slug) return
  const images = experience.images ?? []
  const cover = experience.coverImageUrl ?? (images.find((image) => image.isCover) ?? images[0])?.url ?? null
  const summary = {
    id: experience.id,
    slug: experience.slug,
    title: experience.title,
    shortDescription: experience.shortDescription,
    coverImageUrl: cover,
    municipalityName: experience.municipalityName,
    departmentName: experience.departmentName,
    durationMinutes: experience.durationMinutes,
    price: experience.price,
    averageRating: experience.averageRating,
    hasLimitedCapacity: experience.hasLimitedCapacity,
    maxPeople: experience.maxPeople,
  }
  try {
    const rest = getRecentlyViewed().filter((item) => item.id !== summary.id)
    localStorage.setItem(storageKey, JSON.stringify([summary, ...rest].slice(0, maxItems)))
  } catch {
    // Sin almacenamiento disponible (modo privado): no se recuerda nada.
  }
}
