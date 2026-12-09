import { useTranslation } from 'react-i18next'
import { testimonials } from '../../data/home.js'
import Container from '../ui/Container.jsx'
import SectionHeading from '../ui/SectionHeading.jsx'
import TestimonialCard from '../cards/TestimonialCard.jsx'

function TestimonialsSection() {
  const { t } = useTranslation()

  return (
    <section className="mt-16 bg-surface py-14">
      <Container>
        <SectionHeading eyebrow={t('home.testimonials.eyebrow')} title={t('home.testimonials.title')} />
        <div className="mt-8 grid items-start gap-6 md:grid-cols-3">
          {testimonials.map((testimonial) => (
            <TestimonialCard
              key={testimonial.id}
              author={testimonial.author}
              quote={t(`home.testimonials.items.${testimonial.id}.quote`)}
              trip={t(`home.testimonials.items.${testimonial.id}.trip`)}
            />
          ))}
        </div>
      </Container>
    </section>
  )
}

export default TestimonialsSection
