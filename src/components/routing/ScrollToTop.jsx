import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// Al cambiar de vista se empieza desde arriba. Se respeta la posición al volver con
// el botón "atrás" y los enlaces que apuntan a una sección (#...).
function ScrollToTop() {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()

  useLayoutEffect(() => {
    if (navigationType === 'POP' || hash) return
    window.scrollTo(0, 0)
    // Solo al cambiar de vista: los filtros que cambian la URL no deben mover la página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  return null
}

export default ScrollToTop
