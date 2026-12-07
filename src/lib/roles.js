export const Roles = {
  ADMIN: 'ADMIN',
  OPERADOR: 'OPERADOR',
  VISITANTE: 'VISITANTE',
}

// Pantalla de inicio de cada rol.
export function getRoleHome(role) {
  if (role === Roles.ADMIN) return '/admin'
  if (role === Roles.OPERADOR) return '/operador'
  return '/'
}
