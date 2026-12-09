import { useEffect } from 'react'

// Mientras una ventana a pantalla completa está abierta, el resto de la página queda bloqueado:
// no se desplaza con la rueda y no se puede llegar a sus botones con Tab (atributo inert).
// La ventana debe montarse directamente en <body> (createPortal) para no quedar bloqueada.
// Al cerrarse, el foco vuelve al elemento que la abrió.
function useModalLock(ref) {
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return undefined

    const opener = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const blocked = [...document.body.children].filter((element) => element !== dialog && !element.hasAttribute('inert'))
    blocked.forEach((element) => element.setAttribute('inert', ''))

    const first = dialog.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ;(first ?? dialog).focus()

    return () => {
      blocked.forEach((element) => element.removeAttribute('inert'))
      document.body.style.overflow = previousOverflow
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [ref])
}

export default useModalLock
