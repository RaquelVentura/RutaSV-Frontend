import catSurf from '../assets/home/cat-surf.jpg'
import catCafe from '../assets/home/cat-cafe.jpg'
import catPueblos from '../assets/home/cat-pueblos.jpg'
import catVolcanes from '../assets/home/cat-volcanes.jpg'
import destLibertad from '../assets/home/dest-libertad.jpg'
import destFlores from '../assets/home/dest-flores.jpg'
import destSantaAna from '../assets/home/dest-santa-ana.jpg'

// Estructura de las secciones fijas de la portada. Los textos están en
// src/i18n/locales (home.*), con el mismo id de cada elemento.

export const valueProps = [
  { id: 'local', icon: 'pin' },
  { id: 'groups', icon: 'users' },
  { id: 'purpose', icon: 'heart' },
]

export const categories = [
  { id: 'surf', slugs: ['surf', 'playa'], image: catSurf },
  { id: 'cafe', slugs: ['comida', 'montana', 'parque'], image: catCafe },
  { id: 'pueblos', slugs: ['cultura', 'museo'], image: catPueblos },
  { id: 'volcanes', slugs: ['aventura', 'montana', 'caminata'], image: catVolcanes },
]

// Los nombres de lugares no se traducen.
export const destinations = [
  { id: 'la-libertad', title: 'La Libertad', image: destLibertad },
  { id: 'ruta-de-las-flores', title: 'Ruta de las Flores', image: destFlores },
  { id: 'santa-ana', title: 'Santa Ana', image: destSantaAna },
]

export const steps = [
  { id: 'find', number: '01' },
  { id: 'book', number: '02' },
  { id: 'enjoy', number: '03' },
]

export const testimonials = [
  { id: 'mariana', author: 'Mariana R.' },
  { id: 'carlos', author: 'Carlos M.' },
  { id: 'lucia', author: 'Lucía P.' },
]
