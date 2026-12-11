import i18n, { currentLocale } from '../i18n/index.js'

// Cada estado guarda la clave del texto; `label` se lee en el idioma activo.
export function statusMeta(group, tones) {
  return Object.fromEntries(
    Object.entries(tones).map(([status, tone]) => [
      status,
      {
        tone,
        get label() {
          return i18n.t(`status.${group}.${status}`)
        },
      },
    ]),
  )
}

export const experienceStatusMeta = statusMeta('experience', {
  BORRADOR: 'neutral',
  PUBLICADA: 'success',
  PAUSADA: 'pending',
  RETIRADA: 'danger',
  ARCHIVADA: 'neutral',
})

export const reservationStatusMeta = statusMeta('reservation', {
  PENDIENTE: 'pending',
  CONFIRMADA: 'success',
  PENDIENTE_DECISION: 'pending',
  COMPLETADA: 'info',
  CANCELADA: 'danger',
  RECHAZADA: 'danger',
})

export const paymentStatusMeta = statusMeta('payment', {
  PENDIENTE: 'pending',
  PAGADO_DEMO: 'success',
  REEMBOLSADO_DEMO: 'info',
  REEMBOLSADO_PARCIAL_DEMO: 'info',
})

export const refundStatusMeta = statusMeta('refund', {
  EN_PROCESO: 'pending',
  REALIZADO: 'success',
})

export const availabilityStatusMeta = statusMeta('availability', {
  ABIERTA: 'success',
  AGOTADA: 'pending',
  BLOQUEADA: 'neutral',
  CANCELADA: 'danger',
})

// Getters: cada lectura devuelve el texto del idioma activo.
export const difficultyLabels = {}
for (const level of ['FACIL', 'MODERADA', 'DIFICIL']) {
  Object.defineProperty(difficultyLabels, level, {
    enumerable: true,
    get: () => i18n.t(`difficulty.${level}`),
  })
}

// Domingo a sábado; cada posición se lee en el idioma activo.
export const dayOfWeekLabels = []
for (let day = 0; day < 7; day += 1) {
  Object.defineProperty(dayOfWeekLabels, day, {
    enumerable: true,
    get: () => i18n.t('days.long').split(',')[day],
  })
}

// Primera letra en mayúscula (los nombres de meses y días de Intl vienen en minúscula).
export function capitalize(text) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text
}

export function formatCurrency(amount, currency = 'USD') {
  const num = Number(amount ?? 0)
  return `${currency === 'USD' ? '$' : `${currency} `}${num.toFixed(2)}`
}

export function formatDuration(minutes) {
  if (!minutes || Number(minutes) <= 0) return i18n.t('duration.flexible')
  const total = Number(minutes)
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return i18n.t('duration.minutes', { count: m })
  if (m === 0) return i18n.t('duration.hours', { count: h })
  return i18n.t('duration.hoursMinutes', { hours: h, minutes: m })
}

export function formatDateReadable(isoDate) {
  if (!isoDate) return '—'
  const parts = String(isoDate).slice(0, 10).split('-')
  if (parts.length !== 3) return isoDate
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  return date.toLocaleDateString(currentLocale(), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTimeReadable(isoDateTime) {
  if (!isoDateTime) return '—'
  const date = new Date(isoDateTime)
  if (Number.isNaN(date.getTime())) return isoDateTime
  return date.toLocaleString(currentLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// "2026-12-12" → "sáb, 12 dic"
export function formatShortDate(isoDate) {
  if (!isoDate) return ''
  const [year, month, day] = String(isoDate).slice(0, 10).split('-').map(Number)
  const date = new Date(year, month - 1, day)
  if (Number.isNaN(date.getTime())) return isoDate
  return date.toLocaleDateString(currentLocale(), { weekday: 'short', day: 'numeric', month: 'short' })
}

// "09:00:00" → "9:00 a. m."
export function formatTime(time) {
  if (!time) return ''
  const [hours, minutes] = String(time).split(':').map(Number)
  const date = new Date(2000, 0, 1, hours, minutes || 0)
  if (Number.isNaN(date.getTime())) return time
  return date.toLocaleTimeString(currentLocale(), { hour: 'numeric', minute: '2-digit' })
}
