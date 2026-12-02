// Par «etiqueta / valor» para las fichas de detalle (solicitudes, datos del negocio…).
function DetailItem({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-ink">{children}</dd>
    </div>
  )
}

export default DetailItem
