import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import CategoriesSection from '../components/home/CategoriesSection.jsx'
import DestinationsSection from '../components/home/DestinationsSection.jsx'
import EditorialBanner from '../components/home/EditorialBanner.jsx'
import ExperienceRow from '../components/home/ExperienceRow.jsx'
import HeroSection from '../components/home/HeroSection.jsx'
import NearbyRow from '../components/home/NearbyRow.jsx'
import NewsletterSection from '../components/home/NewsletterSection.jsx'
import OperatorCta from '../components/home/OperatorCta.jsx'
import StepsSection from '../components/home/StepsSection.jsx'
import TestimonialsSection from '../components/home/TestimonialsSection.jsx'
import ValuePropsSection from '../components/home/ValuePropsSection.jsx'
import { becauseYouLiked, categoryRows, loadHomeData } from '../components/home/homeRows.js'
import LoadingIndicator from '../components/feedback/LoadingIndicator.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { formatShortDate, formatTime } from '../lib/formatters.js'
import { getRecentlyViewed } from '../lib/recentlyViewed.js'
import useApiData from '../lib/useApiData.js'
import useFavoriteIds from '../lib/useFavoriteIds.js'
import { getDisplayName } from '../lib/userMenu.js'

const emptyData = {
  pool: [],
  rated: [],
  recent: [],
  affordable: [],
  short: [],
  upcoming: [],
  lastSpots: [],
  comingSoon: [],
  families: [],
  favorites: [],
}

const badgesBy = (items, text) => Object.fromEntries(items.map((item) => [item.experience.id, text(item)]))

function Home() {
  const { t } = useTranslation()
  const { user, isAuthenticated } = useAuth()
  const [recentlyViewed] = useState(getRecentlyViewed)

  const { data, loading } = useApiData(() => loadHomeData(isAuthenticated), [isAuthenticated], {
    initialData: emptyData,
  })
  const { favoriteIds, toggleFavorite } = useFavoriteIds('detail')

  const liked = becauseYouLiked(data.favorites, data.pool)

  // Orden de las filas del inicio. Las que no tienen experiencias no se muestran.
  const rows = [
    { key: 'recentlyViewed', experiences: recentlyViewed },
    {
      key: 'comingSoon',
      experiences: data.comingSoon.map((item) => item.experience),
      badges: badgesBy(data.comingSoon, (item) =>
        t('home.badges.startsIn', { date: formatShortDate(item.startDate), count: item.daysUntilStart }),
      ),
    },
    {
      key: 'upcoming',
      experiences: data.upcoming.map((item) => item.experience),
      badges: badgesBy(data.upcoming, (item) => `${formatShortDate(item.nextDate)} · ${formatTime(item.startTime)}`),
      seeAllTo: '/experiencias',
    },
    { key: 'rated', experiences: data.rated, seeAllTo: '/experiencias?orden=rating' },
    {
      key: 'lastSpots',
      experiences: data.lastSpots.map((item) => item.experience),
      badges: badgesBy(data.lastSpots, (item) => t('home.badges.spotsLeft', { count: item.availableSpots })),
    },
    liked && {
      key: 'becauseLiked',
      experiences: liked.experiences,
      titleParams: { title: liked.sourceTitle },
      seeAllTo: `/experiencias?categoria=${liked.categorySlug}`,
    },
    { key: 'nearby' },
    { key: 'recent', experiences: data.recent, seeAllTo: '/experiencias?orden=recent' },
    { key: 'short', experiences: data.short, seeAllTo: '/experiencias?duracion=corta' },
    {
      key: 'families',
      experiences: data.families.map((item) => item.experience),
      badges: badgesBy(data.families, (item) =>
        item.minAge ? t('home.badges.fromAge', { count: item.minAge }) : t('home.badges.allAges'),
      ),
    },
    { key: 'affordable', experiences: data.affordable, seeAllTo: '/experiencias?orden=price_asc' },
    ...categoryRows(data.pool).map((row) => ({
      key: `category-${row.id}`,
      textKey: 'category',
      title: t(`home.categories.items.${row.id}`),
      experiences: row.experiences,
      seeAllTo: `/experiencias?categoria=${row.slugs.join(',')}`,
    })),
  ].filter(Boolean)

  const hasExperiences = data.pool.length > 0 || recentlyViewed.length > 0

  return (
    <div className="space-y-12">
      {isAuthenticated && user && (
        <section className="-mb-6 w-full px-6 pt-5">
          <h2 className="text-xl font-bold text-ink">
            {t('home.greeting', { name: getDisplayName(user) })}
          </h2>
        </section>
      )}
      <HeroSection />
      <ValuePropsSection />
      <CategoriesSection experiences={loading ? null : data.pool} />

      {loading ? (
        <LoadingIndicator label={t('home.featured.loading')} className="px-6" />
      ) : !hasExperiences ? (
        <section className="w-full px-6">
          <div className="rounded-2xl border border-dashed border-mist bg-surface p-10 text-center">
            <p className="text-base font-semibold text-ink">{t('home.featured.emptyTitle')}</p>
            <p className="mt-1 text-sm text-muted">{t('home.featured.emptyText')}</p>
            <Link
              to="/experiencias"
              className="mt-4 inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
            >
              {t('home.featured.emptyButton')}
            </Link>
          </div>
        </section>
      ) : (
        rows
          .filter((row) => row.key === 'nearby' || row.experiences.length > 0)
          .map((row, index) => {
          // Se alternan los dos estilos de tarjeta para que las filas no se vean iguales.
          const variant = index % 2 === 0 ? 'photo' : 'poster'
          if (row.key === 'nearby') {
            return (
              <NearbyRow key="nearby" variant={variant} pool={data.pool} favoriteIds={favoriteIds} onToggleFavorite={toggleFavorite} />
            )
          }
          const textKey = row.textKey ?? row.key
          return (
            <ExperienceRow
              key={row.key}
              eyebrow={t(`home.rows.${textKey}.eyebrow`)}
              title={row.title ?? t(`home.rows.${textKey}.title`, row.titleParams)}
              text={t(`home.rows.${textKey}.text`, { name: row.title })}
              experiences={row.experiences}
              badges={row.badges}
              seeAllTo={row.seeAllTo}
              favoriteIds={favoriteIds}
              onToggleFavorite={toggleFavorite}
              variant={variant}
            />
          )
        })
      )}

      <DestinationsSection experiences={data.pool} />
      <EditorialBanner />
      <StepsSection />
      <TestimonialsSection experiences={data.rated} />
      <OperatorCta />
      <NewsletterSection />
    </div>
  )
}

export default Home
