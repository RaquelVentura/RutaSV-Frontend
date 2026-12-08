import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

const columns = [
  {
    title: 'discover',
    items: [{ label: 'experiences', to: '/experiencias' }, { label: 'destinations' }, { label: 'localGuides' }],
  },
  {
    title: 'community',
    items: [{ label: 'publish', to: '/operador/solicitud' }, { label: 'responsible' }, { label: 'about' }],
  },
  {
    title: 'support',
    items: [{ label: 'help' }, { label: 'contact' }, { label: 'faq' }],
  },
]

const itemClass = 'text-sm text-white/75'

function Footer() {
  const { t } = useTranslation()

  return (
    <footer className="bg-ink text-white">
      <div className="w-full px-6 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <p className="text-2xl font-extrabold">RutaSV</p>
            <p className="mt-3 max-w-xs text-sm text-white/75">{t('footer.tagline')}</p>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-sm font-semibold">{t(`footer.${column.title}`)}</p>
              <ul className="mt-4 space-y-3">
                {column.items.map((item) => (
                  <li key={item.label}>
                    {item.to ? (
                      <Link to={item.to} className={`${itemClass} hover:text-white`}>
                        {t(`footer.${item.label}`)}
                      </Link>
                    ) : (
                      <span className={itemClass}>{t(`footer.${item.label}`)}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/70">
          <p>
            © {new Date().getFullYear()} RutaSV · {t('footer.madeIn')}
          </p>
          <p>
            {t('footer.privacy')} · {t('footer.terms')} · USD
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
