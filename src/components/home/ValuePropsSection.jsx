import { useTranslation } from 'react-i18next'
import { valueProps } from '../../data/home.js'
import Container from '../ui/Container.jsx'
import Icon from '../ui/Icon.jsx'

function ValuePropsSection() {
  const { t } = useTranslation()

  return (
    <Container className="pt-8">
      <ul className="grid gap-6 sm:grid-cols-3">
        {valueProps.map((item) => (
          <li key={item.id} className="flex items-start gap-3">
            <Icon name={item.icon} className="mt-0.5 h-6 w-6 shrink-0 text-brand" />
            <div>
              <p className="font-bold text-ink">{t(`home.valueProps.${item.id}.title`)}</p>
              <p className="text-sm text-muted">{t(`home.valueProps.${item.id}.description`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </Container>
  )
}

export default ValuePropsSection
