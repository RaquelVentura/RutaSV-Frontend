import { Link } from 'react-router-dom'

// Pantalla centrada para "no encontrado", "selecciona primero…", comprobantes no disponibles, etc.
function PageMessage({ title, description, action }) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-20 text-center">
      <h1 className="text-3xl font-bold text-ink">{title}</h1>
      {description && <p className="mt-2 text-sm text-muted">{description}</p>}
      {action && (
        <Link
          to={action.to}
          className="mt-6 inline-block rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          {action.label}
        </Link>
      )}
    </div>
  )
}

export default PageMessage
