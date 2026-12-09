import { useTranslation } from 'react-i18next'
import hostImage from '../../assets/home/anfitrion-surf.jpg'
import Container from '../ui/Container.jsx'
import LinkButton from '../ui/LinkButton.jsx'

function OperatorCta() {
  const { t } = useTranslation()

  return (
    <Container className="py-16">
      <section className="grid items-center gap-10 md:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-success">{t('home.operatorCta.eyebrow')}</p>
          <h2 className="mt-3 text-3xl font-extrabold text-ink sm:text-4xl">{t('home.operatorCta.title')}</h2>
          <p className="mt-4 text-muted">{t('home.operatorCta.text')}</p>
          <LinkButton to="/registro" className="mt-6">
            {t('home.operatorCta.cta')}
          </LinkButton>
        </div>
        <img
          src={hostImage}
          alt={t('home.operatorCta.alt')}
          loading="lazy"
          className="aspect-[56/33] w-full rounded-2xl object-cover"
        />
      </section>
    </Container>
  )
}

export default OperatorCta
