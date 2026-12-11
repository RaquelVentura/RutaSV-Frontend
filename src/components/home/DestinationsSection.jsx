import { useTranslation } from 'react-i18next'
import { destinationFallbackImage } from '../../data/home.js'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'
import Container from '../ui/Container.jsx'
import DestinationCard from '../cards/DestinationCard.jsx'
import SectionHeading from '../ui/SectionHeading.jsx'
import { destinationsFrom } from './homeRows.js'

// Destinos reales: los departamentos con más experiencias publicadas.
function DestinationsSection({ experiences = [] }) {
  const { t } = useTranslation()
  const destinations = destinationsFrom(experiences)

  if (destinations.length === 0) return null

  return (
    <Container className="pt-16">
      <SectionHeading eyebrow={t('home.destinations.eyebrow')} title={t('home.destinations.title')} />
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {destinations.map((destination) => (
          <DestinationCard
            key={destination.id}
            title={destination.name}
            image={resolveMediaUrl(destination.image) || destinationFallbackImage}
            description={t('home.destinations.count', { count: destination.count })}
            to={`/experiencias?departamento=${destination.id}`}
          />
        ))}
      </div>
    </Container>
  )
}

export default DestinationsSection
