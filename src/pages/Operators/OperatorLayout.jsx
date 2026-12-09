// Panel del operador: menú lateral y el contenido de cada sección.

import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router-dom'
import StaffShell from '../../components/layout/StaffShell.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { Roles } from '../../lib/roles.js'

function OperatorLayout() {
  const { t } = useTranslation()
  const { user } = useAuth()

  const banner =
    user && !user.emailVerified ? (
      <div role="status" className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900 md:px-8">
        <strong>{t('operatorNav.verifyTitle')}</strong> {t('operatorNav.verifyText')}{' '}
        <Link to="/verify-email" className="font-semibold underline">{t('operatorNav.verifyNow')}</Link>
      </div>
    ) : null

  return (
    <StaffShell role={Roles.OPERADOR} banner={banner}>
      <Outlet />
    </StaffShell>
  )
}

export default OperatorLayout
