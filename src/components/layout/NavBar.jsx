import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getUserMenuItems, getUserMenuLabel } from '../../lib/userMenu.js'
import useMobileMenu from '../../lib/useMobileMenu.js'
import LinkButton from '../ui/LinkButton.jsx'
import LanguageSwitcher from './LanguageSwitcher.jsx'
import MenuButton from './MenuButton.jsx'
import UserMenu from './UserMenu.jsx'

const linkClass = 'text-sm font-medium text-ink hover:text-brand'

function NavBar({ user = null, onLogout, onMenuOpen }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const menu = useMobileMenu()

  function handleSearch(event) {
    event.preventDefault()
    const term = query.trim()
    navigate(term ? `/experiencias?q=${encodeURIComponent(term)}` : '/experiencias')
  }

  return (
    <header className="border-b border-mist bg-surface">
      <nav className="flex w-full flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4">
        <Link to="/" className="text-2xl font-extrabold text-brand">
          RutaSV
        </Link>

        <div
          id="site-menu"
          className={`order-last w-full flex-col gap-4 md:order-none md:flex md:w-auto md:flex-1 md:flex-row md:flex-wrap md:items-center md:gap-x-6 ${
            menu.isOpen ? 'flex' : 'hidden'
          }`}
        >
          <form onSubmit={handleSearch} className="w-full md:w-72">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('nav.searchPlaceholder')}
              aria-label={t('nav.searchLabel')}
              className="w-full rounded-full border border-mist bg-canvas px-4 py-2 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </form>

          <div className="flex flex-col gap-4 md:ml-auto md:flex-row md:items-center md:gap-6">
            <Link to="/experiencias" className={linkClass}>
              {t('nav.explore')}
            </Link>
            {user && (
              <Link to="/turista/mi-actividad/reservas" className={linkClass}>
                {t('nav.myReservations')}
              </Link>
            )}
          </div>

          <LanguageSwitcher className="self-start md:self-auto" />
          {!user && (
            <div className="flex items-center gap-3">
              <LinkButton to="/login" variant="outline">
                {t('nav.login')}
              </LinkButton>
              <LinkButton to="/registro">{t('nav.register')}</LinkButton>
            </div>
          )}
        </div>

        {user && (
          <div className="ml-auto min-w-0 max-w-[50%] md:ml-0 md:max-w-sm">
            <UserMenu
              label={getUserMenuLabel(user)}
              items={getUserMenuItems(user)}
              onOpen={onMenuOpen}
              onLogout={onLogout}
            />
          </div>
        )}

        <MenuButton
          isOpen={menu.isOpen}
          onClick={menu.toggle}
          controls="site-menu"
          className={`md:hidden ${user ? '' : 'ml-auto'}`}
        />
      </nav>
    </header>
  )
}

export default NavBar
