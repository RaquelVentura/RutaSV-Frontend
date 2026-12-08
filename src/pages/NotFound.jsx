import { useTranslation } from 'react-i18next'
import LinkButton from '../components/ui/LinkButton.jsx'

function NotFound() {
  const { t } = useTranslation()
  return (
    <section className="w-full px-6 pt-6">
      <h1 className="text-3xl font-extrabold text-ink">{t('notFound.title')}</h1>
      <p className="mt-2 text-muted">{t('notFound.text')}</p>
      <LinkButton to="/" className="mt-6">
        {t('notFound.backHome')}
      </LinkButton>
    </section>
  )
}

export default NotFound
