import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import useApiData from './useApiData.js'

describe('useApiData', () => {
  it('carga los datos, recarga y guarda el error sin perder los datos anteriores', async () => {
    const load = vi.fn().mockResolvedValueOnce(['a']).mockRejectedValueOnce(new Error('falló'))
    const { result } = renderHook(() => useApiData(load, [], { initialData: [] }))

    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.data).toEqual(['a'])

    act(() => result.current.reload())
    await waitFor(() => expect(result.current.error?.message).toBe('falló'))
    expect(result.current.data).toEqual(['a'])
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('descarta la respuesta que llega después de cambiar las dependencias', async () => {
    let resolveFirst
    const load = vi
      .fn()
      .mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce('segundo')
    const { result, rerender } = renderHook(({ id }) => useApiData(() => load(id), [id]), {
      initialProps: { id: 1 },
    })

    rerender({ id: 2 })
    await waitFor(() => expect(result.current.data).toBe('segundo'))
    await act(async () => resolveFirst('primero'))
    expect(result.current.data).toBe('segundo')
  })

  it('no carga nada si enabled es false', () => {
    const load = vi.fn()
    const { result } = renderHook(() => useApiData(load, [], { enabled: false, initialData: 'x' }))
    expect(load).not.toHaveBeenCalled()
    expect(result.current).toMatchObject({ data: 'x', loading: false })
  })
})
