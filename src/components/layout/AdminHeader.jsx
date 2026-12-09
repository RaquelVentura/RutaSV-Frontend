import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from './LanguageSwitcher.jsx'
import MenuButton from './MenuButton.jsx'
import UserMenu from './UserMenu.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import useAdminSearch from '../../lib/useAdminSearch.js'
import useMobileMenu from '../../lib/useMobileMenu.js'
import { getUserMenuItems, getUserMenuLabel } from '../../lib/userMenu.js'
import SearchInput from '../ui/SearchInput.jsx'

// Listas donde el buscador del encabezado filtra en vivo.
const searchableRoutes = ['/admin/solicitudes', '/admin/usuarios', '/admin/operadores', '/admin/experiencias']

const sections = [
  { key: 'summary', to: '/admin', end: true },
  { key: 'requests', to: '/admin/solicitudes' },
  { key: 'users', to: '/admin/usuarios' },
  { key: 'operators', to: '/admin/operadores' },
  { key: 'experiences', to: '/admin/experiencias' },
  { key: 'viewSite', to: '/', end: true },
]

// Enlaces del encabezado: sin forma de botón; solo el hover y el subrayado de la
// sección activa los distinguen.
const sectionClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
    isActive
      ? 'text-brand underline decoration-2 underline-offset-8'
      : 'text-ink hover:bg-canvas hover:text-brand'
  }`

// Encabezado del administrador: es el mismo en el panel y en cualquier página del sitio.
function AdminHeader() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [urlQuery, setUrlQuery] = useAdminSearch()
  const [draft, setDraft] = useState('')
  const menu = useMobileMenu()
  const isSearchable = searchableRoutes.includes(pathname)

  function handleSearchSubmit(event) {
    event.preventDefault()
    if (isSearchable) return
    const term = draft.trim()
    navigate(term ? `/admin/solicitudes?q=${encodeURIComponent(term)}` : '/admin/solicitudes')
    setDraft('')
  }

  return (
    <header className="border-b border-mist bg-surface">
      <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
        <Link to="/admin" className="text-2xl font-extrabold text-brand">
          RutaSV
        </Link>

        <div
          id="admin-menu"
          className={`order-last w-full flex-col gap-3 xl:order-none xl:flex xl:w-auto xl:flex-1 xl:flex-row xl:flex-wrap xl:items-center xl:gap-x-6 ${
            menu.isOpen ? 'flex' : 'hidden'
          }`}
        >
          <form role="search" onSubmit={handleSearchSubmit} className="w-full xl:w-72">
            <SearchInput
              label={t('adminNav.search')}
              placeholder={t('adminNav.search')}
              value={isSearchable ? urlQuery : draft}
              onChange={(event) =>
                isSearchable ? setUrlQuery(event.target.value) : setDraft(event.target.value)
              }
            />
          </form>

          <nav aria-label={t('adminNav.label')} className="flex flex-col gap-1 xl:flex-row xl:flex-wrap xl:items-center">
            {sections.map((section) => (
              <NavLink key={section.key} to={section.to} end={section.end} className={sectionClass}>
                {t(`adminNav.${section.key}`)}
              </NavLink>
            ))}
          </nav>
          <LanguageSwitcher className="self-start sm:hidden" />
        </div>

        <div className="ml-auto flex min-w-0 max-w-[65%] items-center gap-2 sm:gap-4 xl:max-w-sm">
          <LanguageSwitcher className="hidden sm:flex" />
          <div className="min-w-0">
            <UserMenu
              label={getUserMenuLabel(user)}
              items={getUserMenuItems(user)}
              onLogout={logout}
            />
          </div>
          <MenuButton isOpen={menu.isOpen} onClick={menu.toggle} controls="admin-menu" className="xl:hidden" />
        </div>
      </div>
    </header>
  )
}

export default AdminHeader
