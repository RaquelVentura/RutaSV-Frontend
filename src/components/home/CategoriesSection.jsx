import { useTranslation } from 'react-i18next'
import { categories } from '../../data/home.js'
import { getPublicExperiences } from '../../lib/catalogApi.js'
import { categorySlug } from '../../lib/categorySlug.js'
import CategoryCard from '../cards/CategoryCard.jsx'
import Container from '../ui/Container.jsx'
import SectionHeading from '../ui/SectionHeading.jsx'
import useApiData from '../../lib/useApiData.js'

function countMatches(experiences, slugs) {
  return experiences.filter((experience) =>
    (experience.categories ?? []).some((category) => slugs.includes(categorySlug(category.name))),
  ).length
}

function CategoriesSection() {
  const { t } = useTranslation()

  // Sin catálogo, las tarjetas se muestran sin número.
  const { data: experiences } = useApiData(
    () => getPublicExperiences({ pageNumber: 1, pageSize: 100 }).then((response) => response?.data ?? []),
    [],
  )

  return (
    <Container className="pt-16">
      <SectionHeading eyebrow={t('home.categories.eyebrow')} title={t('home.categories.title')} />
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map(({ id, image, slugs }) => (
          <CategoryCard
            key={id}
            title={t(`home.categories.items.${id}`)}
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
