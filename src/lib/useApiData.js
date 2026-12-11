import { useCallback, useEffect, useState } from 'react'

// Carga datos de la API al montar el componente y cada vez que cambian `deps`.
// Si el componente se desmonta o las dependencias cambian antes de que llegue la
// respuesta, esa respuesta se descarta.
//
// - initialData: valor de `data` mientras no hay respuesta.
// - enabled: con false no se carga nada (loading queda en false).
// - resetOnChange: vuelve a mostrar "cargando" y limpia el error en cada recarga.
//   Sin él, la vista conserva los datos anteriores mientras llegan los nuevos.
//
// Devuelve { data, setData, error, loading, reload }.
function useApiData(load, deps, { initialData = null, enabled = true, resetOnChange = false } = {}) {
  const [data, setData] = useState(initialData)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(enabled)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false
    Promise.resolve()
      .then(() => {
        if (resetOnChange && !cancelled) {
          setLoading(true)
          setError(null)
        }
        return load()
      })
      .then((result) => {
        if (cancelled) return
        setData(result)
        setError(null)
      })
      .catch((reason) => {
        if (!cancelled) setError(reason)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // `load` se define en cada render; las dependencias reales las indica quien llama.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled, reloadKey])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  return { data, setData, error, loading, reload }
}

export default useApiData
