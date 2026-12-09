// URL base de la API: absoluta en producción (p. ej. VITE_API_URL=https://api.ejemplo.com/api)
// o relativa (/api) en desarrollo, donde el proxy de Vite la reenvía al backend.
export const apiBaseUrl = (import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '')

// Origen del backend sin el sufijo /api. Queda vacío si la URL es relativa,
// para que las rutas /api/... sigan pasando por el proxy de Vite.
export const apiOrigin = /^https?:\/\//i.test(apiBaseUrl)
  ? apiBaseUrl.replace(/\/api$/i, '')
  : ''

const absoluteUrlPattern = /^(https?:|blob:|data:)/i

// Convierte las rutas de archivos que devuelve el backend (/api/.../file?objectKey=...)
// en URLs que apuntan al dominio de la API y no al del frontend.
export function resolveMediaUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return ''
  const value = url.trim()
  if (absoluteUrlPattern.test(value)) return value
  if (value.startsWith('/')) return `${apiOrigin}${value}`
  return value
}

// URL completa de un endpoint de la API para usar con fetch(), p. ej. apiUrl('/auth/me').
export function apiUrl(path) {
  return `${apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`
}
