import { useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { getRoleHome } from '../../lib/roles.js'

// Login y Registro son solo para quien no tiene sesión. Se mira la sesión que había
// al abrir la pantalla: al iniciar sesión desde el formulario, cada página decide
// a dónde ir y esta ruta no debe adelantarse.
function GuestRoute() {
  const { user, isAuthenticated } = useAuth()
  const [hadSession] = useState(isAuthenticated)

  if (hadSession && user) {
    return <Navigate to={getRoleHome(user.role)} replace />
  }

  return <Outlet />
}

export default GuestRoute
