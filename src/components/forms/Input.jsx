const base = 'rounded-xl border border-mist bg-canvas text-ink'

const sizes = {
  xs: 'px-2.5 py-2 text-xs',
  sm: 'w-full px-3 py-2 text-sm',
  md: 'w-full px-3.5 py-2.5 text-sm',
}

// Campo de texto de los paneles (operador y admin): una sola definición de estilo.
function Input({ size = 'md', className = '', ...props }) {
  return <input className={`${base} ${sizes[size]} ${className}`.trim()} {...props} />
}

export default Input
