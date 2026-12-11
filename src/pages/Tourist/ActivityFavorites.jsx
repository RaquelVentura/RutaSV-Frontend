import { useTranslation } from 'react-i18next'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import ExperienceCard from '../../components/cards/ExperienceCard.jsx'
import MiActividadShell from '../../components/tourist/MiActividadShell.jsx'
import { getMyFavorites, removeFavorite } from '../../lib/bookingApi.js'
import { extractApiError } from '../../lib/catalogApi.js'
import { formatDuration } from '../../lib/formatters.js'
import { notify } from '../../lib/notify.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'
import i18n from '../../i18n/index.js'
import useApiData from '../../lib/useApiData.js'

function ActivityFavorites() {
  const { t } = useTranslation()

  const {
    data: favorites,
    setData: setFavorites,
    error,
    loading,
  } = useApiData(() => getMyFavorites(), [], { initialData: [] })
  const errorMessage = error ? extractApiError(error, i18n.t('favorites.loadError')).message : ''

  async function handleRemove(experienceId) {
    try {
      await removeFavorite(experienceId)
      setFavorites((prev) => prev.filter((item) => item.experienceId !== experienceId))
      notify.success(t('detail.favoriteRemoved'))
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  return (
    <MiActividadShell>
      <p className="text-base font-bold text-ink">
        {t('favorites.saved', { count: favorites.length })}
      </p>

      {errorMessage && (
        <FloatingNotice key={errorMessage} tone="error">
          {errorMessage}
        </FloatingNotice>
      )}

      {loading ? (
        <LoadingIndicator label={t('favorites.loading')} />
      ) : favorites.length === 0 ? (
        <EmptyState
          title={t('favorites.emptyTitle')}
          description={t('favorites.emptyText')}
          action={{ to: '/experiencias', label: t('favorites.explore') }}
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
              spots={experience.hasLimitedCapacity ? experience.maxPeople : t('card.open')}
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
