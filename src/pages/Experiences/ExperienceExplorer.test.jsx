import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../../config/axios.js'
import { AuthContext } from '../../context/AuthContext.jsx'
import ExperienceExplorer from './ExperienceExplorer.jsx'

vi.mock('../../config/axios.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

const sampleExperiences = [
  {
    id: 'exp-1',
    slug: 'surf-el-tunco',
    title: 'Surf al atardecer en El Tunco',
    shortDescription: 'Aprende surf con instructores locales.',
    municipalityName: 'Tamanique',
    departmentName: 'La Libertad',
    departmentId: 5,
    categories: [{ id: 3, name: 'Surf' }],
    latitude: 13.4926,
    longitude: -89.3831,
    durationMinutes: 120,
    price: 45,
    averageRating: 4.9,
    hasLimitedCapacity: true,
    maxPeople: 6,
    coverImageUrl: 'https://example.com/surf.jpg',
  },
]

beforeEach(() => {
  vi.clearAllMocks()
  api.get.mockImplementation((url) => {
    if (url === '/categories') {
      return Promise.resolve({ data: [{ id: 1, name: 'Playa' }, { id: 3, name: 'Surf' }] })
    }
    if (url === '/departments') {
      return Promise.resolve({ data: [{ id: 5, name: 'La Libertad' }] })
    }
    if (url === '/favorites/ids') {
      return Promise.resolve({ data: [] })
    }
    if (url === '/experiences') {
      return Promise.resolve({
        data: {
          data: sampleExperiences,
          totalRecords: 1,
          totalPages: 1,
          currentPage: 1,
          pageSize: 9,
        },
      })
    }
    return Promise.resolve({ data: [] })
  })
})

afterEach(() => {
  cleanup()
  delete window.matchMedia
})

function usePhoneScreen() {
  window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })
}

function renderExplorer(path = '/experiencias', isAuthenticated = true) {
  return render(
    <AuthContext.Provider value={{ user: isAuthenticated ? { id: 'u1', role: 'VISITANTE' } : null, isAuthenticated }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/experiencias" element={<ExperienceExplorer />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('Explorar experiencias (integrado con Backend)', () => {
  it('carga catálogo, categorías y departamentos desde el backend', async () => {
    renderExplorer()

    expect(await screen.findByText('Surf al atardecer en El Tunco')).toBeInTheDocument()
    expect(screen.getByText('1 experiencia para descubrir')).toBeInTheDocument()
  })

  it('envía filtros y ordenamiento a GET /experiences', async () => {
    renderExplorer()
    await screen.findByText('Surf al atardecer en El Tunco')

    fireEvent.change(screen.getByLabelText('Ordenar por'), {
      target: { value: 'price_asc' },
    })

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        '/experiences',
        expect.objectContaining({
          params: expect.objectContaining({ sortBy: 'price_asc' }),
        }),
      )
    })
  })

  it('filtra el departamento  por departamento y categoría desde el panel lateral', async () => {
    renderExplorer()
    await screen.findByText('Surf al atardecer en El Tunco')

    expect(screen.getByRole('option', { name: 'La Libertad' })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: 'La Libertad' })).not.toBeInTheDocument()
  })

  it('filtra por categoría desde el panel lateral', async () => {
    renderExplorer()
    await screen.findByText('Surf al atardecer en El Tunco')

    fireEvent.click(screen.getByRole('checkbox', { name: 'Playa' }))
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar filtros' }))
    expect(await screen.findByText('No encontramos experiencias con esos filtros.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('checkbox', { name: 'Playa' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Surf' }))
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar filtros' }))
    expect(await screen.findByText('Surf al atardecer en El Tunco')).toBeInTheDocument()
  })

  it('llega filtrado por las categorías indicadas en el enlace', async () => {
    renderExplorer('/experiencias?categoria=playa')

    expect(await screen.findByText('No encontramos experiencias con esos filtros.')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Playa' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Surf' })).not.toBeChecked()
  })

  it('muestra las experiencias de cualquiera de las categorías del enlace', async () => {
    renderExplorer('/experiencias?categoria=surf,playa')

    expect(await screen.findByText('Surf al atardecer en El Tunco')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Surf' })).toBeChecked())
    expect(screen.getByRole('checkbox', { name: 'Playa' })).toBeChecked()
  })

  it('en el teléfono filtra al instante con los botones − y +', async () => {
    usePhoneScreen()
    renderExplorer()
    await screen.findByText('Surf al atardecer en El Tunco')

    const people = screen.getByRole('group', { name: 'Personas' })
    expect(people).toHaveTextContent('2')
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Más personas' }))
    }
    // La experiencia admite hasta 6 personas.
    expect(people).toHaveTextContent('7')
    expect(screen.getByText('No encontramos experiencias con esos filtros.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Más precio máximo' }))
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        '/experiences',
        expect.objectContaining({ params: expect.objectContaining({ maxPrice: 10 }) }),
      )
    })
  })

  it('en el teléfono las categorías se despliegan en una lista', async () => {
    usePhoneScreen()
    renderExplorer()
    await screen.findByText('Surf al atardecer en El Tunco')
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /categoría: todas/i }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Playa' }))
    expect(screen.getByRole('button', { name: /categoría: playa/i })).toBeInTheDocument()
    expect(screen.getByText('No encontramos experiencias con esos filtros.')).toBeInTheDocument()
  })

  it('cambia entre vista de lista y de mapa', async () => {
    renderExplorer()
    await screen.findByText('Surf al atardecer en El Tunco')

    fireEvent.click(screen.getByRole('button', { name: 'Vista en mapa' }))
    expect(screen.getByRole('application', { name: /mapa de experiencias/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver detalle' })).toHaveAttribute('href', '/experiencias/surf-el-tunco')
  })

  it('permite agregar y quitar de favoritos desde la tarjeta', async () => {
    api.post.mockResolvedValueOnce({ status: 204 })
    api.delete.mockResolvedValueOnce({ status: 204 })

    renderExplorer()
    await screen.findByText('Surf al atardecer en El Tunco')

    const favButton = screen.getByRole('button', { name: 'Agregar a favoritos' })
    fireEvent.click(favButton)

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/favorites/exp-1')
    })

    const removeFavButton = await screen.findByRole('button', { name: 'Quitar de favoritos' })
    fireEvent.click(removeFavButton)

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith('/favorites/exp-1')
    })
  })
})
