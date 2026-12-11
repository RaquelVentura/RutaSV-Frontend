import { useEffect } from 'react'

// Ejecuta onEscape al presionar Escape mientras el componente está montado.
function useEscapeKey(onEscape) {
  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape') onEscape()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onEscape])
}

export default useEscapeKey
