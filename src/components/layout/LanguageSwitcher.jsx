import { useTranslation } from 'react-i18next'
import { languages } from '../../i18n/index.js'

// Selector de idioma de los encabezados. La elección se recuerda en este navegador.
function LanguageSwitcher({ className = '' }) {
  const { t, i18n } = useTranslation()

  return (
    <div role="group" aria-label={t('language.label')} className={`flex items-center rounded-full border border-mist p-0.5 ${className}`}>
      {languages.map((language) => {
        const active = i18n.language === language
        return (
          <button
            key={language}
            type="button"
            lang={language}
            onClick={() => i18n.changeLanguage(language)}
            aria-pressed={active}
            aria-label={t(`language.${language}`)}
            className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${
              active ? 'bg-brand text-white' : 'text-muted hover:text-brand'
            }`}
          >
            {language}
          </button>
        )
      })}
    </div>
  )
}

export default LanguageSwitcher
