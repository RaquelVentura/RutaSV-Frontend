import i18n from '../i18n/index.js'
import { resolveMediaUrl } from '../lib/resolveMediaUrl.js'

// Carrusel de acceso (Login y Registro): primero el logotipo y después las
// portadas de las experiencias publicadas, con el negocio que las ofrece.
export const logoSlide = {
  id: 'logo',
  type: 'logo',
  get alt() {
    return i18n.t('auth.carousel.logoAlt')
  },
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
