// Textos fijos de las vistas de administración (traducidos en i18n/locales).
import i18n from '../i18n/index.js'

export const roleDescriptions = ['VISITANTE', 'OPERADOR', 'ADMIN'].map((role) => ({
  role,
  get text() {
    return i18n.t(`roleDescriptions.${role}`)
  },
}))
