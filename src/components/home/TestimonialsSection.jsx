import { useTranslation } from 'react-i18next'
import { getExperienceReviews } from '../../lib/reviewsApi.js'
import useApiData from '../../lib/useApiData.js'
import Container from '../ui/Container.jsx'
import SectionHeading from '../ui/SectionHeading.jsx'
import TestimonialCard from '../cards/TestimonialCard.jsx'

const maxExperiences = 6
const maxTestimonials = 3

// "María Rodríguez" → "María R."
function shortName(name = '') {
  const [first = '', last = ''] = name.trim().split(/\s+/)
  return last ? `${first} ${last.charAt(0)}.` : first
}

// La mejor reseña con comentario de cada experiencia bien calificada.
async function loadTestimonials(experiences) {
  const candidates = experiences.filter((exp) => exp.totalReviews > 0).slice(0, maxExperiences)
  const results = await Promise.allSettled(
    candidates.map((exp) => getExperienceReviews(exp.id, { pageNumber: 1, pageSize: 10 })),
  )
  return results
    .map((result, index) => {
      if (result.status !== 'fulfilled') return null
      const reviews = (result.value?.data ?? []).filter((review) => review.comment?.trim() && review.rating >= 4)
      const best = reviews.sort((a, b) => b.rating - a.rating || new Date(b.createdAt) - new Date(a.createdAt))[0]
      return best ? { ...best, experience: candidates[index] } : null
    })
    .filter(Boolean)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, maxTestimonials)
}

// Testimonios reales: reseñas publicadas de las experiencias mejor calificadas.
// Si todavía no hay reseñas con comentario, la sección no se muestra.
function TestimonialsSection({ experiences = [] }) {
  const { t } = useTranslation()
  const ids = experiences.map((exp) => exp.id).join(',')
  const { data: testimonials } = useApiData(() => loadTestimonials(experiences), [ids], {
    initialData: [],
    enabled: experiences.length > 0,
  })

  if (testimonials.length === 0) return null

  return (
    <section className="mt-16 bg-surface py-14">
      <Container>
        <SectionHeading eyebrow={t('home.testimonials.eyebrow')} title={t('home.testimonials.title')} />
        <div className="mt-8 grid items-start gap-6 md:grid-cols-3">
          {testimonials.map((review) => (
            <TestimonialCard
              key={review.id}
              rating={review.rating}
              author={shortName(review.visitorName)}
              quote={review.comment.trim()}
              trip={review.experience.title}
              to={`/experiencias/${review.experience.slug}`}
            />
          ))}
        </div>
      </Container>
    </section>
  )
}

export default TestimonialsSection
