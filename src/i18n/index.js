import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import es from './locales/es.json'

export const languages = ['es', 'en']
const storageKey = 'rutasv-idioma'

function initialLanguage() {
  try {
    const saved = localStorage.getItem(storageKey)
    return languages.includes(saved) ? saved : 'es'
  } catch {
    return 'es'
  }
}

i18n.use(initReactI18next).init({
  resources: { es: { translation: es }, en: { translation: en } },
  lng: initialLanguage(),
  // Si falta un texto en inglés, se muestra el de español.
  fallbackLng: 'es',
  initAsync: false,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
})

function syncDocument(language) {
  if (typeof document !== 'undefined') document.documentElement.lang = language
}

syncDocument(i18n.language)
i18n.on('languageChanged', (language) => {
  syncDocument(language)
  try {
    localStorage.setItem(storageKey, language)
  } catch {
    // Sin almacenamiento: el idioma vuelve a español al recargar.
  }
})

// Configuración regional para fechas y números.
export function currentLocale() {
  return i18n.language === 'en' ? 'en-US' : 'es-SV'
}

export default i18n
