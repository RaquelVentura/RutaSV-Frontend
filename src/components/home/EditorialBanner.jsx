import { useTranslation } from 'react-i18next'
import editorialImage from '../../assets/home/editorial-cafe.jpg'
import Container from '../ui/Container.jsx'
import LinkButton from '../ui/LinkButton.jsx'

function EditorialBanner() {
  const { t } = useTranslation()

  return (
    <section className="mt-16 bg-success-soft py-14">
      <Container className="grid items-center gap-10 md:grid-cols-2">
        <img
          src={editorialImage}
          alt={t('home.editorial.alt')}
          loading="lazy"
          className="aspect-[3/2] w-full rounded-2xl object-cover"
        />
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-success">{t('home.editorial.eyebrow')}</p>
          <h2 className="mt-3 text-3xl font-extrabold text-ink sm:text-4xl">{t('home.editorial.title')}</h2>
          <p className="mt-4 text-muted">{t('home.editorial.text')}</p>
          <p className="mt-4 text-sm font-semibold text-ink">{t('home.editorial.meta')}</p>
          <LinkButton to="/experiencias" variant="outline" className="mt-6">
            {t('home.editorial.cta')}
          </LinkButton>
        </div>
      </Container>
    </section>
  )
}

export default EditorialBanner
