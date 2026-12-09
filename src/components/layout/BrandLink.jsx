import { Link } from 'react-router-dom'
import icon from '../../assets/brand/rutasv-icon.png'

// Logotipo del encabezado: el ícono de la marca (logo sin letras) junto al nombre.
function BrandLink({ to = '/', className = '', size = 'md' }) {
  const iconClass = size === 'lg' ? 'h-10' : 'h-9'
  const textClass = size === 'lg' ? 'text-2xl' : 'text-[22px]'
  return (
    <Link to={to} className={`flex shrink-0 items-center gap-2 font-extrabold tracking-tight text-brand ${textClass} ${className}`}>
      <img src={icon} alt="" className={`${iconClass} w-auto`} />
      RutaSV
    </Link>
  )
}

export default BrandLink
