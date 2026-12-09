import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import NavBar from '../components/layout/NavBar.jsx'
import i18n from './index.js'
import en from './locales/en.json'
import es from './locales/es.json'

function keysOf(object, prefix = '') {
  return Object.entries(object).flatMap(([key, value]) =>
    value && typeof value === 'object' ? keysOf(value, `${prefix}${key}.`) : [`${prefix}${key}`],
  )
}

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('es')
})

describe('Traducción de la interfaz', () => {
  it('español e inglés tienen las mismas claves', () => {
    expect(keysOf(en).sort()).toEqual(keysOf(es).sort())
  })

  it('cambia el idioma desde el selector y lo recuerda', () => {
    render(
      <MemoryRouter>
        <NavBar />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Explorar' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'English' }))

    expect(screen.getByRole('link', { name: 'Explore' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')
    expect(localStorage.getItem('rutasv-idioma')).toBe('en')
    expect(document.documentElement.lang).toBe('en')
  })
})
