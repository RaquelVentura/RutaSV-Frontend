import { useSyncExternalStore } from 'react'

const query = '(min-width: 1024px)' // el mismo corte que `lg:` en Tailwind

function subscribe(onChange) {
  const media = window.matchMedia?.(query)
  media?.addEventListener('change', onChange)
  return () => media?.removeEventListener('change', onChange)
}

// Para pintar un diseño u otro (no solo ocultarlo) según el ancho de la pantalla.
export default function useIsDesktop() {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? true)
}
