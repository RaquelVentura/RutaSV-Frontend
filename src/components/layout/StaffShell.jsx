import { useTranslation } from 'react-i18next'
import PanelSearch from './PanelSearch.jsx'
import PanelShell from './PanelShell.jsx'
import { Roles } from '../../lib/roles.js'

const adminItems = [
  { key: 'summary', to: '/admin', icon: 'chart', end: true },
  { key: 'requests', to: '/admin/solicitudes', icon: 'inbox', searchable: true },
  { key: 'users', to: '/admin/usuarios', icon: 'users', searchable: true },
  { key: 'operators', to: '/admin/operadores', icon: 'briefcase', searchable: true },
  { key: 'experiences', to: '/admin/experiencias', icon: 'grid', searchable: true },
  { key: 'viewSite', to: '/', icon: 'external', end: true },
]

const operatorItems = [
  { key: 'summary', to: '/operador', icon: 'chart', end: true },
  { key: 'experiences', to: '/operador/experiencias', icon: 'grid', searchable: true },
  { key: 'slots', to: '/operador/cupos', icon: 'calendar' },
  { key: 'reservations', to: '/operador/reservas', icon: 'ticket', searchable: true },
  { key: 'reviews', to: '/operador/resenas', icon: 'star' },
  { key: 'settings', to: '/operador/configuracion', icon: 'settings' },
  { key: 'viewSite', to: '/', icon: 'external', end: true },
]

// El mismo menú lateral para admin y operador, tanto en su panel como en el sitio
// público, para que la navegación no cambie de lugar al moverse entre ellos.
function StaffShell({ role, banner = null, contentClassName, children }) {
  const { t } = useTranslation()
  const isAdmin = role === Roles.ADMIN
  const ns = isAdmin ? 'adminNav' : 'operatorNav'
  const items = (isAdmin ? adminItems : operatorItems).map((item) => ({ ...item, label: t(`${ns}.${item.key}`) }))

  return (
    <PanelShell
      homeTo={isAdmin ? '/admin' : '/operador'}
      title={t(`${ns}.panelTitle`)}
      navLabel={t(`${ns}.label`)}
      navId={isAdmin ? 'admin-menu' : 'operator-menu'}
      roleLabel={t(`${ns}.panelTitle`)}
      items={items}
      search={
        <PanelSearch
          label={t(`${ns}.search`)}
          sections={items.filter((item) => item.key !== 'viewSite')}
        />
      }
      banner={banner}
      contentClassName={contentClassName}
    >
      {children}
    </PanelShell>
  )
}

export default StaffShell
