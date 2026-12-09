import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

const waitMs = 5000
const googleClientId =
  import.meta.env.VITE_GOOGLE_CLIENT_ID || 'GOOGLE_CLIENT_ID_PLACEHOLDER'

function GoogleSignIn(props) {
  const { t, i18n } = useTranslation()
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
        {/* La librería solo toma el idioma del proveedor al montarlo: la clave lo vuelve a
            montar (y a dibujar el botón) cada vez que cambia el idioma. */}
        <GoogleOAuthProvider key={i18n.language} clientId={googleClientId} locale={i18n.language}>
          <GoogleLogin {...props} />
        </GoogleOAuthProvider>
      </div>
      {blocked && (
        <p role="note" className="max-w-sm text-center text-xs text-muted">
          {t('common.googleBlocked')}
        </p>
      )}
    </div>
  )
}

export default GoogleSignIn
