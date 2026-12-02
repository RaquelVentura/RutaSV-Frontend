const base = 'w-full rounded-xl border border-mist bg-canvas text-ink'

const sizes = {
  xs: 'p-3 text-xs',
  sm: 'p-3 text-sm',
  compact: 'px-3 py-2 text-sm',
  md: 'px-3.5 py-2.5 text-sm',
}

// Área de texto de los paneles, con el mismo estilo que Input.
function Textarea({ size = 'md', className = '', ...props }) {
  return <textarea className={`${base} ${sizes[size]} ${className}`.trim()} {...props} />
}

export default Textarea
