import { useTranslation } from 'react-i18next'
import { steps } from '../../data/home.js'
import Container from '../ui/Container.jsx'
import SectionHeading from '../ui/SectionHeading.jsx'

function StepsSection() {
  const { t } = useTranslation()

  return (
    <Container className="pt-16">
      <SectionHeading eyebrow={t('home.steps.eyebrow')} title={t('home.steps.title')} />
      <ol className="mt-8 grid gap-8 md:grid-cols-3">
        {steps.map((step) => (
          <li key={step.id}>
            <p className="text-3xl font-extrabold text-brand">{step.number}</p>
            <h3 className="mt-3 text-lg font-bold text-ink">{t(`home.steps.items.${step.id}.title`)}</h3>
            <p className="mt-2 text-muted">{t(`home.steps.items.${step.id}.description`)}</p>
          </li>
        ))}
      </ol>
    </Container>
  )
}

export default StepsSection
