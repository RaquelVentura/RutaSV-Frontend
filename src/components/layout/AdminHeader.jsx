import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import UserMenu from './UserMenu.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import useAdminSearch from '../../lib/useAdminSearch.js'
import { getUserMenuItems, getUserMenuLabel } from '../../lib/userMenu.js'
import SearchInput from '../ui/SearchInput.jsx'

// Listas donde el buscador del encabezado filtra en vivo.
const searchableRoutes = ['/admin/solicitudes', '/admin/usuarios', '/admin/operadores', '/admin/experiencias']

const sections = [
  { label: 'Resumen', to: '/admin', end: true },
  { label: 'Solicitudes', to: '/admin/solicitudes' },
  { label: 'Usuarios', to: '/admin/usuarios' },
  { label: 'Operadores', to: '/admin/operadores' },
  { label: 'Experiencias', to: '/admin/experiencias' },
  { label: 'Ver sitio', to: '/', end: true },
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
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [urlQuery, setUrlQuery] = useAdminSearch()
  const [draft, setDraft] = useState('')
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

        <form role="search" onSubmit={handleSearchSubmit} className="hidden md:block md:w-72">
          <SearchInput
            label="¿Qué vas a gestionar?"
            placeholder="¿Qué vas a gestionar?"
            value={isSearchable ? urlQuery : draft}
            onChange={(event) =>
              isSearchable ? setUrlQuery(event.target.value) : setDraft(event.target.value)
            }
          />
        </form>

        <nav aria-label="Secciones del panel" className="flex flex-wrap items-center gap-1">
          {sections.map((section) => (
            <NavLink key={section.label} to={section.to} end={section.end} className={sectionClass}>
              {section.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-4">
          <span className="hidden text-xs font-semibold text-brand sm:inline">ES / EN ▾</span>
          <UserMenu
            label={getUserMenuLabel(user)}
            items={getUserMenuItems(user)}
            onLogout={logout}
          />
        </div>
      </div>
    </header>
  )
}

export default AdminHeader
