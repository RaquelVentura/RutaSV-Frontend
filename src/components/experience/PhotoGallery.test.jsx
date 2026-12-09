import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PhotoGallery from './PhotoGallery.jsx'

const photos = ['/a.jpg', '/b.jpg', '/c.jpg']

function renderGallery() {
  return render(
    <>
      <PhotoGallery photos={photos} title="Ruinas de Cihuatán" totalPhotos={3} />
      <button type="button">Reservar</button>
    </>,
  )
}

describe('PhotoGallery', () => {
  it('bloquea el fondo mientras el visor está abierto y lo libera al cerrarlo', () => {
    const { container } = renderGallery()
    const opener = screen.getByRole('button', { name: 'Ampliar foto 2' })
    opener.focus()
    fireEvent.click(opener)

    const viewer = screen.getByRole('dialog', { name: /Foto 2 de 3/ })
    expect(container).toHaveAttribute('inert')
    expect(viewer).not.toHaveAttribute('inert')
    expect(viewer.contains(document.activeElement)).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(container).not.toHaveAttribute('inert')
    expect(document.body.style.overflow).toBe('')
    expect(opener).toHaveFocus()
  })

  it('la cuadrícula de fotos también bloquea el fondo', () => {
    const { container } = renderGallery()
    fireEvent.click(screen.getAllByRole('button', { name: 'Ver las 3 fotos' })[0])

    expect(screen.getByRole('dialog', { name: 'Fotos de Ruinas de Cihuatán' })).toBeInTheDocument()
    expect(container).toHaveAttribute('inert')

    fireEvent.click(screen.getByRole('button', { name: 'Ampliar foto 3 de 3' }))
    expect(screen.getByRole('dialog', { name: /Foto 3 de 3/ })).toBeInTheDocument()
    expect(container).toHaveAttribute('inert')

    fireEvent.click(screen.getByRole('button', { name: 'Volver' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(container).not.toHaveAttribute('inert')
    expect(document.body.style.overflow).toBe('')
  })
})
