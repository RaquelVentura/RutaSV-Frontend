import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from './LanguageSwitcher.jsx'
import MenuButton from './MenuButton.jsx'
import UserMenu from './UserMenu.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import useMobileMenu from '../../lib/useMobileMenu.js'
import { getUserMenuItems, getUserMenuLabel } from '../../lib/userMenu.js'

const navigation = [
  { to: '/operador', key: 'summary', end: true },
  { to: '/operador/experiencias', key: 'experiences' },
  { to: '/operador/cupos', key: 'slots' },
  { to: '/operador/reservas', key: 'reservations' },
  { to: '/operador/resenas', key: 'reviews' },
  { to: '/operador/configuracion', key: 'settings' },
  { to: '/', key: 'viewSite', end: true },
]

// Enlaces del encabezado: sin forma de botón; el hover y el subrayado de la
// sección activa los distinguen (igual que en el panel del admin).
function NavigationLink({ item, label }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
          isActive
            ? 'text-brand underline decoration-2 underline-offset-8'
            : 'text-ink hover:bg-canvas hover:text-brand'
        }`
      }
    >
      {label}
    </NavLink>
  )
}

// Encabezado del operador: es el mismo en el panel y en cualquier página del sitio.
function OperatorHeader() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const menu = useMobileMenu()

  return (
    <header className="border-b border-black/10 bg-white">
      <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 md:px-8 lg:px-12 2xl:px-16">
        <Link to="/operador" className="text-[28px] font-extrabold tracking-tight text-brand">
          RutaSV
        </Link>

        <nav
          id="operator-menu"
          aria-label={t('operatorNav.label')}
          className={`order-last w-full flex-col gap-1 xl:order-none xl:flex xl:w-auto xl:flex-row xl:flex-wrap xl:items-center ${
            menu.isOpen ? 'flex' : 'hidden'
          }`}
        >
          {navigation.map((item) => (
            <NavigationLink key={item.key} item={item} label={t(`operatorNav.${item.key}`)} />
          ))}
          <LanguageSwitcher className="mt-2 self-start sm:hidden" />
        </nav>

        <div className="ml-auto flex min-w-0 max-w-[65%] items-center gap-2 xl:max-w-sm">
          <LanguageSwitcher className="hidden sm:flex" />
          <div className="min-w-0">
            <UserMenu
              label={getUserMenuLabel(user)}
              items={getUserMenuItems(user)}
              onLogout={logout}
            />
          </div>
          <MenuButton isOpen={menu.isOpen} onClick={menu.toggle} controls="operator-menu" className="xl:hidden" />
        </div>
      </div>
    </header>
  )
}

export default OperatorHeader
