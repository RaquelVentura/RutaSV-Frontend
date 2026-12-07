import { useState } from 'react'
import { useLocation } from 'react-router-dom'

// Menú del encabezado en pantallas pequeñas. Se recuerda en qué vista se abrió,
// así se cierra solo al navegar a otra.
export default function useMobileMenu() {
  const { key } = useLocation()
  const [openedAt, setOpenedAt] = useState(null)
  const isOpen = openedAt === key

  return { isOpen, toggle: () => setOpenedAt(isOpen ? null : key) }
}
