const base = 'rounded-xl border border-mist bg-canvas text-ink'

const sizes = {
  xs: 'px-2.5 py-2 text-xs',
  sm: 'w-full px-3 py-2 text-sm',
  md: 'w-full px-3.5 py-2.5 text-sm',
}

// Lista desplegable de los paneles, con el mismo estilo que Input.
function Select({ size = 'md', className = '', ...props }) {
  return <select className={`${base} ${sizes[size]} ${className}`.trim()} {...props} />
}

export default Select
