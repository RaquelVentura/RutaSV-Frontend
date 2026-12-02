import { GoogleLogin } from '@react-oauth/google'
import { useEffect, useRef, useState } from 'react'

const waitMs = 5000

function GoogleSignIn(props) {
  const containerRef = useRef(null)
  const [blocked, setBlocked] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      const container = containerRef.current
      setBlocked(Boolean(container) && !container.querySelector('iframe, button, [role="button"]'))
    }, waitMs)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={containerRef} className="flex justify-center">
        <GoogleLogin {...props} />
      </div>
      {blocked && (
        <p role="note" className="max-w-sm text-center text-xs text-muted">
          No se pudo cargar el botón de Google. Revisa que tu navegador o alguna extensión no esté
          bloqueando accounts.google.com, y recarga la página.
        </p>
      )}
    </div>
  )
}

export default GoogleSignIn
