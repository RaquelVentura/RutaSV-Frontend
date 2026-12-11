import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../config/axios.js'
import Home from './Home.jsx'

vi.mock('../config/axios.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

const newExperience = {
  id: 'exp-2',
  slug: 'cafe-en-apaneca',
  title: 'Café en Apaneca',
  shortDescription: 'Recorrido por una finca de café.',
  municipalityName: 'Apaneca',
  departmentName: 'Ahuachapán',
  durationMinutes: 180,
  price: 20,
  averageRating: 0,
  totalReviews: 0,
  hasLimitedCapacity: false,
  coverImageUrl: 'https://example.com/cafe.jpg',
}

beforeEach(() => {
  vi.clearAllMocks()
  api.get.mockImplementation((url, config) => {
    if (url === '/experiences/exp-1/reviews') {
      return Promise.resolve({
        data: {
          data: [
            { id: 'r1', rating: 5, comment: 'Una tarde inolvidable.', visitorName: 'Mariana Rodríguez', createdAt: '2026-11-20T10:00:00Z' },
            { id: 'r2', rating: 3, comment: 'Bien.', visitorName: 'Leo Mena', createdAt: '2026-11-21T10:00:00Z' },
          ],
        },
      })
    }
    if (url === '/discover/upcoming') {
      return Promise.resolve({
        data: [{ experience: newExperience, nextDate: '2026-12-12', startTime: '09:00:00', availableSpots: 5, totalCapacity: 10 }],
      })
    }
    if (url === '/discover/last-spots') {
      return Promise.resolve({
        data: [{ experience: { ...newExperience, id: 'exp-3', slug: 'kayak', title: 'Kayak en Suchitlán' }, availableSpots: 2 }],
      })
    }
    if (url === '/discover/coming-soon') {
      return Promise.resolve({
        data: [{ experience: { ...newExperience, id: 'exp-4', slug: 'navidad', title: 'Luces de Navidad' }, startDate: '2026-12-25', startTime: '18:00:00', daysUntilStart: 14 }],
      })
    }
    if (url === '/experiences' && config?.params?.sortBy === 'recent') {
      return Promise.resolve({ data: { data: [newExperience] } })
    }
    if (url === '/experiences' && config?.params?.sortBy === 'price_asc') {
      return Promise.resolve({ data: { data: [] } })
    }
    if (url === '/experiences') {
      return Promise.resolve({
        data: {
          data: [
            {
              id: 'exp-1',
              slug: 'surf-al-atardecer-el-tunco',
              title: 'Surf al atardecer en El Tunco',
              shortDescription: 'Clase guiada de surf para todos los niveles.',
              municipalityName: 'Tamanique',
              departmentName: 'La Libertad',
              durationMinutes: 120,
              price: 45,
              averageRating: 4.9,
              totalReviews: 2,
              hasLimitedCapacity: true,
              maxPeople: 6,
              departmentId: 5,
              latitude: 13.49,
              longitude: -89.38,
              coverImageUrl: 'https://example.com/surf.jpg',
            },
          ],
          totalRecords: 1,
          totalPages: 1,
          currentPage: 1,
          pageSize: 6,
        },
      })
    }
    return Promise.resolve({ data: [] })
  })
})

afterEach(() => {
  cleanup()
  localStorage.clear()
})

function SearchLocation() {
  const location = useLocation()
  return <p>{`${location.pathname}${location.search}`}</p>
}

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/experiencias" element={<SearchLocation />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Home', () => {
  it('muestra el hero y las secciones principales', () => {
    renderHome()

    expect(
      screen.getByRole('heading', { name: /el salvador se vive, no solo se visita/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /qué te mueve hoy/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /tu próxima aventura en tres pasos/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /conoces un lugar que merece ser vivido/i })).toBeInTheDocument()
  })

  it('muestra filas horizontales con datos reales y «Ver más» hacia el catálogo ordenado', async () => {
    renderHome()

    const rated = await screen.findByRole('region', { name: 'Mejor calificadas' }, { timeout: 4000 })
    expect(within(rated).getByRole('heading', { name: 'Surf al atardecer en El Tunco' })).toBeInTheDocument()
    expect(within(rated).getByText('$45.00 USD')).toBeInTheDocument()
    expect(within(rated).getByText('Hasta 6 pers.')).toBeInTheDocument()
    expect(within(rated).getByRole('link', { name: 'Ver más →' })).toHaveAttribute('href', '/experiencias?orden=rating')

    const recent = screen.getByRole('region', { name: 'Nuevas en RutaSV' })
    expect(within(recent).getByRole('heading', { name: 'Café en Apaneca' })).toBeInTheDocument()
    // Una fila sin experiencias no se muestra.
    expect(screen.queryByRole('region', { name: 'Planes accesibles' })).not.toBeInTheDocument()
    expect(api.get).toHaveBeenCalledWith('/experiences', {
      params: expect.objectContaining({ sortBy: 'rating', minRating: 1 }),
    })
  })

  it('muestra próximas salidas, últimos cupos y lo que viene pronto con su dato destacado', async () => {
    renderHome()

    const upcoming = await screen.findByRole('region', { name: 'Próximas salidas' })
    expect(within(upcoming).getByText(/12 dic.*9:00/i)).toBeInTheDocument()
    const lastSpots = screen.getByRole('region', { name: 'Últimos cupos' })
    expect(within(lastSpots).getByText('¡Quedan 2 cupos!')).toBeInTheDocument()
    const comingSoon = screen.getByRole('region', { name: 'Se vienen estas fechas' })
    expect(within(comingSoon).getByText(/25 dic · Faltan 14 días/)).toBeInTheDocument()
  })

  it('muestra los destinos reales y las vistas recientes guardadas en el navegador', async () => {
    localStorage.setItem(
      'rutasv:recently-viewed',
      JSON.stringify([{ id: 'exp-9', slug: 'volcan', title: 'Volcán de Santa Ana', price: 30 }]),
    )
    renderHome()

    const recent = await screen.findByRole('region', { name: 'Vistas recientemente' })
    expect(within(recent).getByRole('heading', { name: 'Volcán de Santa Ana' })).toBeInTheDocument()
    const destination = await screen.findByRole('link', { name: /La Libertad →/ })
    expect(destination).toHaveAttribute('href', '/experiencias?departamento=5')
    expect(within(destination).getByText('1 experiencia')).toBeInTheDocument()
  })

  it('ordena por cercanía solo después de compartir la ubicación', async () => {
    const getCurrentPosition = vi.fn((success) => success({ coords: { latitude: 13.5, longitude: -89.4 } }))
    Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true })
    renderHome()

    const nearby = await screen.findByRole('region', { name: 'Cerca de ti' })
    expect(getCurrentPosition).not.toHaveBeenCalled()
    fireEvent.click(within(nearby).getByRole('button', { name: 'Usar mi ubicación' }))

    expect(await within(nearby).findByRole('heading', { name: 'Surf al atardecer en El Tunco' })).toBeInTheDocument()
    expect(within(nearby).getByText(/^A \d+(\.\d)? km$/)).toBeInTheDocument()
    delete navigator.geolocation
  })

  it('muestra como testimonios las mejores reseñas reales', async () => {
    renderHome()

    expect(await screen.findByRole('heading', { name: /lo dicen quienes ya fueron/i }, { timeout: 4000 })).toBeInTheDocument()
    expect(screen.getByText('“Una tarde inolvidable.”')).toBeInTheDocument()
    expect(screen.getByText('Mariana R.')).toBeInTheDocument()
    expect(screen.queryByText('“Bien.”')).not.toBeInTheDocument()
  })

  it('lleva cada tarjeta de categoría al catálogo ya filtrado', () => {
    renderHome()

    fireEvent.click(screen.getByRole('link', { name: /volcanes y aventura/i }))
    expect(screen.getByText('/experiencias?categoria=aventura,montana,caminata')).toBeInTheDocument()
  })

  it('cuenta las experiencias reales de cada categoría', async () => {
    api.get.mockResolvedValue({
      data: {
        data: [
          { id: 'a', slug: 'a', title: 'Cumbre', categories: [{ id: 2, name: 'Montaña' }] },
          { id: 'b', slug: 'b', title: 'Cráter', categories: [{ id: 7, name: 'Aventura' }] },
          { id: 'c', slug: 'c', title: 'Olas', categories: [{ id: 3, name: 'Surf' }] },
        ],
      },
    })
    renderHome()

    expect(
      await screen.findByRole('link', { name: /volcanes y aventura 2 experiencias/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /surf y playa 1 experiencia$/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /pueblos con encanto 0 experiencias/i })).toBeInTheDocument()
  })

  it('rota en la portada las 5 experiencias mejor calificadas', async () => {
    api.get.mockResolvedValue({
      data: {
        data: [
          { id: 'a', slug: 'cumbre', title: 'Cumbre', averageRating: 5, coverImageUrl: 'https://example.com/a.jpg' },
          { id: 'b', slug: 'olas', title: 'Olas', averageRating: 4.5, coverImageUrl: 'https://example.com/b.jpg' },
        ],
      },
    })
    renderHome()

    expect(await screen.findByRole('link', { name: '★ 5.0 · Cumbre' }, { timeout: 4000 })).toHaveAttribute(
      'href',
      '/experiencias/cumbre',
    )
    expect(api.get).toHaveBeenCalledWith(
      '/experiences',
      expect.objectContaining({ params: expect.objectContaining({ pageSize: 5, sortBy: 'rating' }) }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Experiencia siguiente' }))
    expect(screen.getByRole('link', { name: '★ 4.5 · Olas' })).toBeInTheDocument()
  })

  it('busca desde la portada y lleva el término al catálogo', () => {
    renderHome()

    fireEvent.change(screen.getByRole('searchbox', { name: /buscar experiencias desde la portada/i }), {
      target: { value: 'surf' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(screen.getByText('/experiencias?q=surf')).toBeInTheDocument()
  })

  it('valida el correo del boletín', () => {
    renderHome()

    fireEvent.click(screen.getByRole('button', { name: /quiero inspirarme/i }))
    expect(screen.getByText(/ingresa tu correo/i)).toBeInTheDocument()
  })
})
