import { useEffect, useState } from 'react'
import { categories } from '../../data/home.js'
import { getPublicExperiences } from '../../lib/catalogApi.js'
import { categorySlug } from '../../lib/categorySlug.js'
import CategoryCard from '../cards/CategoryCard.jsx'
import Container from '../ui/Container.jsx'
import SectionHeading from '../ui/SectionHeading.jsx'

function countMatches(experiences, slugs) {
  return experiences.filter((experience) =>
    (experience.categories ?? []).some((category) => slugs.includes(categorySlug(category.name))),
  ).length
}

function CategoriesSection() {
  const [experiences, setExperiences] = useState(null)

  useEffect(() => {
    let cancelled = false
    getPublicExperiences({ pageNumber: 1, pageSize: 100 })
      .then((response) => {
        if (!cancelled) setExperiences(response?.data ?? [])
      })
      // Sin catálogo, las tarjetas se muestran sin número.
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <Container className="pt-16">
      <SectionHeading eyebrow="Encuentra tu forma de viajar" title="¿Qué te mueve hoy?" />
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map(({ id, title, image, slugs }) => (
          <CategoryCard
            key={id}
            title={title}
            image={image}
            count={experiences ? countMatches(experiences, slugs) : null}
            to={`/experiencias?categoria=${slugs.join(',')}`}
          />
        ))}
      </div>
    </Container>
  )
}

export default CategoriesSection
