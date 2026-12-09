import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Icon from '../ui/Icon.jsx'

const itemClass = ({ isActive }) =>
  `flex min-w-0 flex-1 flex-col items-center gap-1 px-2 pb-2 pt-2.5 text-[11px] font-semibold transition-colors ${
    isActive ? 'text-brand' : 'text-muted hover:text-ink'
  }`

// Navegación inferior solo en pantallas pequeñas: lo más usado queda al alcance del pulgar.
function BottomNav({ user = null }) {
  const { t } = useTranslation()
  const items = [
    { to: '/experiencias', icon: 'compass', label: t('nav.explore') },
    { to: '/mis-reservas', icon: 'ticket', label: t('nav.bookings') },
    user
      ? { to: '/perfil', icon: 'user', label: t('nav.profile') }
      : { to: '/login', icon: 'user', label: t('nav.profile') },
  ]

  return (
    <nav
      aria-label={t('nav.bottomLabel')}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-mist bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} className={itemClass}>
          <Icon name={item.icon} className="h-5 w-5" />
          <span className="max-w-full truncate">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default BottomNav
