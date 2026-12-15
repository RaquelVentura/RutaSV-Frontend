import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext.jsx'
import { Roles } from './roles.js'
import { addFavorite, getMyFavoriteIds, removeFavorite } from './bookingApi.js'
import { extractApiError } from './catalogApi.js'
import { notify } from './notify.js'
import useApiData from './useApiData.js'

// Ids de las experiencias favoritas de la sesión y el botón para marcar o quitar.
// `messages` es el grupo de textos de los avisos ('detail' o 'explorer').
// `onLoginRequired` reemplaza el aviso por defecto cuando no hay sesión.
// Los favoritos son solo de los visitantes: para el operador y el admin,
// `toggleFavorite` es undefined y las tarjetas no muestran el corazón.
function useFavoriteIds(messages = 'detail', { onLoginRequired } = {}) {
  const { t } = useTranslation()
  const { isAuthenticated, user } = useAuth()
  const canFavorite = !isAuthenticated || user?.role === Roles.VISITANTE
  const { data, setData } = useApiData(() => getMyFavoriteIds(), [], {
    initialData: [],
    enabled: isAuthenticated && canFavorite,
  })
  const favoriteIds = isAuthenticated ? data : []

  async function toggleFavorite(experienceId) {
    if (!isAuthenticated) {
      if (onLoginRequired) onLoginRequired()
      else notify.error(t('explorer.loginForFavorites'))
      return
    }
    try {
      if (favoriteIds.includes(experienceId)) {
        await removeFavorite(experienceId)
        setData((prev) => prev.filter((id) => id !== experienceId))
        notify.success(t(`${messages}.favoriteRemoved`))
      } else {
        await addFavorite(experienceId)
        setData((prev) => [...prev, experienceId])
        notify.success(t(`${messages}.favoriteAdded`))
      }
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  return { favoriteIds, toggleFavorite: canFavorite ? toggleFavorite : undefined }
}

export default useFavoriteIds
