import i18n from '../i18n/index.js'
import { Roles } from './roles.js'

// Etiqueta y opciones del menú de usuario. Son las mismas en el sitio público
// y en los paneles de admin y operador, para que el menú no cambie según la pantalla.

export function getDisplayName(user) {
  return (
    user?.name ||
    [user?.given_name, user?.family_name].filter(Boolean).join(' ') ||
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.email ||
    i18n.t('userMenu.defaultName')
  )
}

export function getInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export function getUserMenuLabel(user) {
  const name = getDisplayName(user)
  return `${getInitials(name)} · ${name}`
}

export function getUserMenuItems(user) {
  const items = [{ to: '/perfil', label: i18n.t('userMenu.profile') }]

  if (user?.role === Roles.OPERADOR) {
    items.push(
      { to: '/operador', label: i18n.t('userMenu.operatorPanel') },
      { to: '/operador/configuracion', label: i18n.t('userMenu.businessSettings') },
    )
  }
  if (user?.role === Roles.ADMIN) {
    items.push({ to: '/admin', label: i18n.t('userMenu.adminPanel') })
  }
  if (user?.role === Roles.OPERADOR || user?.role === Roles.ADMIN) {
    items.push({ to: '/', label: i18n.t('userMenu.viewSite') })
  }
  if (user && !user.emailVerified) {
    items.push({ to: '/verify-email', label: i18n.t('userMenu.verifyEmail') })
  }

  return items
}
