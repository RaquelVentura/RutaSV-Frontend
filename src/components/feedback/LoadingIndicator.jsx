import { useTranslation } from 'react-i18next'

// Aviso visible mientras llega el contenido del servidor.
function LoadingIndicator({ label, className = '' }) {
  const { t } = useTranslation()
  return (
    <div
      role="status"
      className={`flex min-h-40 flex-col items-center justify-center gap-3 py-10 text-center ${className}`}
    >
      <span
        aria-hidden="true"
        className="h-10 w-10 animate-spin rounded-full border-4 border-mist border-t-brand"
      />
      <p className="text-sm font-semibold text-muted">{label ?? t('common.loading')}</p>
    </div>
  )
}

export default LoadingIndicator
