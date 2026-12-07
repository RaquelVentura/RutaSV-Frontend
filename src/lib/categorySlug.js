// «Paseo en lancha» → «paseo-en-lancha», igual que los slugs de categoría del backend.
export function categorySlug(name = '') {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
}
