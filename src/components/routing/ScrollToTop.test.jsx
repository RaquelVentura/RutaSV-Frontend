import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ScrollToTop from './ScrollToTop.jsx'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ScrollToTop', () => {
  it('sube al inicio al cambiar de vista, pero no al cambiar solo los parámetros', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <Link to="/experiencias">Explorar</Link>
        <Link to="/experiencias?categoria=surf">Surf</Link>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('link', { name: 'Explorar' }))
    expect(scrollTo).toHaveBeenCalledWith(0, 0)

    scrollTo.mockClear()
    fireEvent.click(screen.getByRole('link', { name: 'Surf' }))
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
