import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Button from '../ui/Button.jsx'
import Container from '../ui/Container.jsx'
import FormField from '../forms/FormField.jsx'

function NewsletterSection() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  // Se guarda la clave para que el aviso cambie de idioma junto con la página.
  const [notice, setNotice] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    // La suscripción se conectará al backend cuando exista el servicio de correo.
    setNotice(email.trim() ? 'home.newsletter.thanks' : 'home.newsletter.required')
  }

  return (
    <section className="bg-info-soft py-12">
      <Container className="grid items-center gap-8 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">{t('home.newsletter.title')}</h2>
          <p className="mt-2 text-muted">{t('home.newsletter.text')}</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <FormField
              id="newsletter-email"
              type="email"
              label={t('home.newsletter.label')}
              placeholder={t('home.newsletter.placeholder')}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <Button type="submit" className="py-3.5">
            {t('home.newsletter.cta')}
          </Button>
        </form>
        {notice && (
          <p role="status" className="text-sm text-muted md:col-span-2 md:text-right">
            {t(notice)}
          </p>
        )}
      </Container>
    </section>
  )
}

export default NewsletterSection
