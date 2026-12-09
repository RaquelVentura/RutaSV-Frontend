import i18n from '../i18n/index.js'

// «Paseo en lancha» → «paseo-en-lancha», igual que los slugs de categoría del backend.
export function categorySlug(name = '') {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
}

// Nombre de la categoría en el idioma activo; si no hay traducción, el de la API.
export function categoryLabel(name = '') {
  return i18n.t(`categoryNames.${categorySlug(name)}`, { defaultValue: name })
}
