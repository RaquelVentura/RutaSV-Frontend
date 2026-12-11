// Etiqueta corta sobre un control de los paneles (Input, Select, Textarea…).
function Field({ id, label, className, children }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-muted">
        {label}
      </label>
      {children}
    </div>
  )
}

export default Field
