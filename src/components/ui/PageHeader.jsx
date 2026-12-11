// Encabezado de las páginas de los paneles (admin y operador): etiqueta, título,
// subtítulo y, a la derecha, una acción opcional.
function PageHeader({ eyebrow, title, subtitle, action, align = 'end' }) {
  return (
    <header className={`flex flex-wrap justify-between gap-4 ${align === 'start' ? 'items-start' : 'items-end'}`}>
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-brand">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm leading-6 text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}

export default PageHeader
