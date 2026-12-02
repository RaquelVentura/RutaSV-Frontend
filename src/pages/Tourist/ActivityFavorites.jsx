import { useEffect, useState } from 'react'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import ExperienceCard from '../../components/cards/ExperienceCard.jsx'
import MiActividadShell from '../../components/tourist/MiActividadShell.jsx'
import { getMyFavorites, removeFavorite } from '../../lib/bookingApi.js'
import { extractApiError } from '../../lib/catalogApi.js'
import { formatDuration } from '../../lib/formatters.js'
import { notify } from '../../lib/notify.js'

function ActivityFavorites() {
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    async function fetchFavorites() {
      try {
        const items = await getMyFavorites()
        if (!cancelled) {
          setErrorMessage('')
          setFavorites(items)
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(extractApiError(error, 'No se pudieron cargar tus favoritos.').message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchFavorites()
    return () => {
      cancelled = true
    }
  }, [])

  async function handleRemove(experienceId) {
    try {
      await removeFavorite(experienceId)
      setFavorites((prev) => prev.filter((item) => item.experienceId !== experienceId))
      notify.success('Experiencia quitada de favoritos.')
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  return (
    <MiActividadShell>
      <p className="text-base font-bold text-ink">
        {favorites.length} {favorites.length === 1 ? 'experiencia guardada' : 'experiencias guardadas'}
      </p>

      {errorMessage && (
        <FloatingNotice key={errorMessage} tone="error">
          {errorMessage}
        </FloatingNotice>
      )}

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-2xl border border-mist bg-surface" />
          ))}
        </div>
      ) : favorites.length === 0 ? (
        <EmptyState
          title="Todavía no has guardado favoritos"
          description="Toca el ícono de corazón en cualquier experiencia para tenerla siempre a mano."
          action={{ to: '/experiencias', label: 'Explorar experiencias' }}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {favorites.map(({ experienceId, experience }) => (
            <ExperienceCard
              key={experienceId}
              slug={experience.slug}
              image={experience.coverImageUrl}
              location={`${experience.municipalityName}, ${experience.departmentName}`}
              rating={experience.averageRating}
              title={experience.title}
              details={`${formatDuration(experience.durationMinutes)} · ${experience.shortDescription}`}
              price={experience.price}
              spots={experience.hasLimitedCapacity ? experience.maxPeople : 'Abierto'}
              isFavorite
              onToggleFavorite={() => handleRemove(experienceId)}
            />
          ))}
        </div>
      )}
    </MiActividadShell>
  )
}

export default ActivityFavorites
