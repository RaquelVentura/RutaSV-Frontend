import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { distanceKm } from '../../lib/geo.js'
import ExperienceRow from './ExperienceRow.jsx'
import { rowSize } from './homeRows.js'

// «Cerca de ti»: ordena el catálogo por distancia. Solo pide la ubicación
// cuando el usuario toca el botón (o si ya la había permitido antes).
function NearbyRow({ variant, pool, favoriteIds, onToggleFavorite }) {
  const { t } = useTranslation()
  const [coords, setCoords] = useState(null)
  const [status, setStatus] = useState('idle')
  const supported = typeof navigator !== 'undefined' && Boolean(navigator.geolocation)

  const locate = useCallback(() => {
    if (!supported) return
    setStatus('locating')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({ lat: position.coords.latitude, lng: position.coords.longitude })
        setStatus('ready')
      },
      () => setStatus('denied'),
      { timeout: 10000, maximumAge: 10 * 60 * 1000 },
    )
  }, [supported])

  useEffect(() => {
    if (!supported || !navigator.permissions?.query) return
    let cancelled = false
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((result) => {
        if (!cancelled && result.state === 'granted') locate()
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [supported, locate])

  if (!supported || pool.length === 0) return null

  const nearby = coords
    ? pool
        .filter((exp) => exp.latitude && exp.longitude)
        .map((exp) => ({ exp, km: distanceKm(coords, { lat: exp.latitude, lng: exp.longitude }) }))
        .sort((a, b) => a.km - b.km)
        .slice(0, rowSize)
    : []
  const badges = Object.fromEntries(
    nearby.map(({ exp, km }) => [exp.id, t('home.badges.distance', { km: km < 10 ? km.toFixed(1) : Math.round(km) })]),
  )

  return (
    <ExperienceRow
      eyebrow={t('home.rows.nearby.eyebrow')}
      title={t('home.rows.nearby.title')}
      text={t('home.rows.nearby.text')}
      experiences={nearby.map(({ exp }) => exp)}
      badges={badges}
      favoriteIds={favoriteIds}
      onToggleFavorite={onToggleFavorite}
      variant={variant}
    >
      {coords ? undefined : (
        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-dashed border-mist bg-surface p-6">
          <p className="flex-1 text-sm text-muted">
            {status === 'denied' ? t('home.rows.nearby.denied') : t('home.rows.nearby.ask')}
          </p>
          <button
            type="button"
            onClick={locate}
            disabled={status === 'locating'}
            className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {status === 'locating' ? t('home.rows.nearby.locating') : t('home.rows.nearby.button')}
          </button>
        </div>
      )}
    </ExperienceRow>
  )
}

export default NearbyRow
