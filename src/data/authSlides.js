import { resolveMediaUrl } from '../lib/resolveMediaUrl.js'

// Carrusel de acceso (Login y Registro): primero el logotipo y después las
// portadas de las experiencias publicadas, con el negocio que las ofrece.
export const logoSlide = {
  id: 'logo',
  type: 'logo',
  alt: 'RutaSV: una gota de ubicación con el volcán y el mar, un maletín y una hoja verde',
}

export function toExperienceSlides(experiences) {
  return experiences
    .filter((experience) => experience.coverImageUrl)
    .map((experience) => ({
      id: String(experience.id),
      type: 'ad',
      image: resolveMediaUrl(experience.coverImageUrl),
      alt: experience.title,
      label: experience.companyTradeName,
      title: experience.title,
      text: experience.shortDescription,
    }))
}
