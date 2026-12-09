import { Link } from 'react-router-dom'

const sizes = {
  // Listas de los paneles del admin
  compact: { box: 'px-6 py-16', title: 'text-sm font-bold', text: 'text-xs' },
  // Listados del operador y del turista, con acción para empezar
  default: { box: 'p-12', title: 'text-lg font-bold', text: 'text-sm' },
  // Mensaje corto dentro de una sección
  note: { box: 'p-8', title: 'text-sm font-semibold', text: 'text-sm' },
}

// Estado vacío de un listado: título, explicación y, si hace falta, un botón de acción.
function EmptyState({ title, description, action, size = 'default', dashed = size !== 'compact', icon, className = '' }) {
  const style = sizes[size]
  return (
    <div
      className={`rounded-2xl border bg-surface text-center ${dashed ? 'border-dashed border-mist' : 'border-mist'} ${style.box} ${className}`.trim()}
    >
      {icon}
      {title && <h2 className={`${icon ? 'mt-3 ' : ''}${style.title} text-ink`}>{title}</h2>}
      {description && <p className={`mt-1 ${style.text} text-muted`}>{description}</p>}
      {action && (
        <Link
          to={action.to}
          className="mt-5 inline-block rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          {action.label}
        </Link>
      )}
    </div>
  )
}

export default EmptyState
