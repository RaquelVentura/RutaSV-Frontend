import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import BrandLink from './BrandLink.jsx'
import LanguageSwitcher from './LanguageSwitcher.jsx'
import MenuButton from './MenuButton.jsx'
import UserMenu from './UserMenu.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import useIsDesktop from '../../lib/useIsDesktop.js'
import useMobileMenu from '../../lib/useMobileMenu.js'
import { getDisplayName, getUserMenuItems, getUserMenuLabel } from '../../lib/userMenu.js'
import Icon from '../ui/Icon.jsx'

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
    isActive ? 'bg-info-soft text-brand' : 'text-ink hover:bg-canvas hover:text-brand'
  }`

const collapsedKey = 'panelMenuCollapsed'

// Armazón de admin y operador (en su panel y en el sitio público): menú a la
// izquierda y barra superior con buscador, idioma y usuario. La hamburguesa
// oculta o muestra el menú; bajo 1024 px lo abre como cajón.
function PanelShell({
  homeTo,
  title,
  navLabel,
  navId,
  items,
  search = null,
  roleLabel,
  banner = null,
  contentClassName = 'px-5 pb-12 pt-8 md:px-8',
  children,
}) {
  const { user, logout } = useAuth()
  const menu = useMobileMenu()
  const isDesktop = useIsDesktop()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(collapsedKey) === '1')
  const isExpanded = isDesktop ? !collapsed : menu.isOpen

  function toggleMenu() {
    if (!isDesktop) {
      menu.toggle()
      return
    }
    setCollapsed((value) => {
      localStorage.setItem(collapsedKey, value ? '0' : '1')
      return !value
    })
  }

  return (
    <div
      className={`min-h-screen bg-canvas text-ink ${collapsed ? '' : 'lg:grid lg:grid-cols-[248px_minmax(0,1fr)]'}`}
    >
      {menu.isOpen && (
        <div aria-hidden="true" onClick={menu.toggle} className="fixed inset-0 z-40 bg-ink/40 lg:hidden" />
      )}

      <aside
        id={navId}
        className={`${
          menu.isOpen ? 'fixed inset-y-0 left-0 z-50 flex w-72 shadow-xl' : 'hidden'
        } flex-col border-r border-mist bg-surface px-4 py-6 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-auto lg:shadow-none ${
          collapsed ? 'lg:hidden' : 'lg:flex'
        }`}
      >
        {/* Como en GitHub: la X para cerrar vive dentro del menú, junto al logo. */}
        <div className="flex items-center justify-between gap-2">
          <BrandLink to={homeTo} size="lg" className="px-2" />
          <MenuButton isOpen onClick={toggleMenu} controls={navId} className="text-muted hover:text-ink" />
        </div>

        <p className="mt-8 px-3 text-[11px] font-bold uppercase tracking-wider text-muted">{title}</p>
        <nav aria-label={navLabel} className="mt-2 flex flex-col gap-1">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
              <Icon name={item.icon} className="h-5 w-5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto rounded-2xl border border-mist p-4">
          <p className="truncate text-sm font-bold text-ink">{getDisplayName(user)}</p>
          <p className="mt-0.5 text-xs text-muted">{roleLabel}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b border-mist bg-surface/95 px-5 py-3 backdrop-blur md:px-8">
          {!isExpanded && (
            <>
              <MenuButton isOpen={false} onClick={toggleMenu} controls={navId} className="border border-mist" />
              <BrandLink to={homeTo} />
            </>
          )}
          {search && <div className="order-last w-full md:order-none md:max-w-sm md:flex-1">{search}</div>}
          <div className="ml-auto flex min-w-0 items-center gap-3">
            <LanguageSwitcher className="hidden sm:flex" />
            <div className="min-w-0 max-w-[14rem]">
              <UserMenu label={getUserMenuLabel(user)} items={getUserMenuItems(user)} onLogout={logout} />
            </div>
          </div>
        </header>
        {banner}
        <main className={`flex-1 ${contentClassName}`}>{children}</main>
      </div>
    </div>
  )
}

export default PanelShell
