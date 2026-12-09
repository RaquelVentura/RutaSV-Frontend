import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

// Foto con el nombre encima y degradado oscuro abajo para que el texto se lea.
function CategoryCard({ title, count, image, to = '/experiencias' }) {
  const { t } = useTranslation()

  return (
    <Link
      to={to}
      className="group relative block aspect-[3/2] overflow-hidden rounded-2xl bg-ink shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
    >
      <img
        src={image}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
      <div className="absolute inset-x-4 bottom-3 text-white">
        <h3 className="text-lg font-bold">{title}</h3>
        {count != null && <p className="text-sm text-white/85">{t('card.experiences', { count })}</p>}
      </div>
    </Link>
  )
}

export default CategoryCard
