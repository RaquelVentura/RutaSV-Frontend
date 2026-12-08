import i18n from '../i18n/index.js'
import { ApiError } from './ApiError.js'

const fallbackMessage = () => i18n.t('errors.unexpected')

export function getErrorMessages(error) {
  if (error instanceof ApiError) {
    const fieldMessages = Object.values(error.fieldErrors).flat()
    if (fieldMessages.length > 0) return fieldMessages
    if (error.status === 403) {
      return [i18n.t('errors.forbidden')]
    }
    if (error.status >= 500) {
      return [i18n.t('errors.server')]
    }
    return [error.message || fallbackMessage()]
  }

  if (error instanceof TypeError) {
    return [i18n.t('errors.network')]
  }

  return [error?.message || fallbackMessage()]
}

export function getErrorMessage(error) {
  return getErrorMessages(error).join(' ')
}
