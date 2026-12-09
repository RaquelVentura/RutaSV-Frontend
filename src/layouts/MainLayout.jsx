import { Outlet } from 'react-router-dom'
import BottomNav from '../components/layout/BottomNav.jsx'
import Footer from '../components/layout/Footer.jsx'
import NavBar from '../components/layout/NavBar.jsx'
import StaffShell from '../components/layout/StaffShell.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { Roles } from '../lib/roles.js'

// El admin y el operador conservan su menú lateral también en el sitio público;
// el resto de usuarios ve el encabezado del sitio.
function MainLayout() {
  const { user, logout, refreshSession } = useAuth()
  const isStaff = user?.role === Roles.ADMIN || user?.role === Roles.OPERADOR

  if (isStaff) {
    return (
      <StaffShell role={user.role} contentClassName="pb-10">
        <Outlet />
        <div className="mt-10">
          <Footer />
        </div>
      </StaffShell>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <NavBar user={user} onLogout={logout} onMenuOpen={refreshSession} />
      <main className="w-full max-w-none flex-1 pb-10 max-md:pb-24">
        <Outlet />
      </main>
      <Footer />
      <BottomNav user={user} />
    </div>
  )
}

export default MainLayout
