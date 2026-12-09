import { useTranslation } from 'react-i18next'
import Icon from '../ui/Icon.jsx'

// Botón hamburguesa. `className` define desde qué ancho de pantalla se oculta.
function MenuButton({ isOpen, onClick, controls, className = '' }) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isOpen ? t('nav.closeMenu') : t('nav.openMenu')}
      aria-expanded={isOpen}
      aria-controls={controls}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${className}`}
    >
      <Icon name={isOpen ? 'close' : 'menu'} />
    </button>
  )
}

export default MenuButton
