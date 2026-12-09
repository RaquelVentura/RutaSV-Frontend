import { useTranslation } from 'react-i18next'
import { destinations } from '../../data/home.js'
import Container from '../ui/Container.jsx'
import DestinationCard from '../cards/DestinationCard.jsx'
import SectionHeading from '../ui/SectionHeading.jsx'

function DestinationsSection() {
  const { t } = useTranslation()

  return (
    <Container className="pt-16">
      <SectionHeading eyebrow={t('home.destinations.eyebrow')} title={t('home.destinations.title')} />
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {destinations.map((destination) => (
          <DestinationCard
            key={destination.id}
            title={destination.title}
            image={destination.image}
            description={t(`home.destinations.items.${destination.id}`)}
          />
        ))}
      </div>
    </Container>
  )
}

export default DestinationsSection
