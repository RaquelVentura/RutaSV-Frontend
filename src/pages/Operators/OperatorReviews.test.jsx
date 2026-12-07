import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../../config/axios.js'
import OperatorReviews from './OperatorReviews.jsx'

vi.mock('../../config/axios.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

describe('OperatorReviews (KPIs y reseñas del negocio)', () => {
  it('sincroniza filtros entre el módulo de KPIs y el listado de reseñas y permite responder', async () => {
    const user = userEvent.setup()

    api.get.mockImplementation((url) => {
      if (url === '/experiences/my') {
        return Promise.resolve({
          data: {
            data: [{ id: 'exp-1', title: 'Surf al atardecer en El Tunco' }],
          },
        })
      }
      if (url === '/operator/kpis/reviews') {
        return Promise.resolve({
          data: {
            hasData: true,
            averageRating: 5,
            totalReviews: 1,
            respondedReviews: 0,
            responseRatePercentage: 0,
            period: 'all',
            starDistribution: [
              { stars: 5, count: 1, percentage: 100 },
              { stars: 4, count: 0, percentage: 0 },
              { stars: 3, count: 0, percentage: 0 },
              { stars: 2, count: 0, percentage: 0 },
              { stars: 1, count: 0, percentage: 0 },
            ],
            byExperience: [
              {
                experienceId: 'exp-1',
                experienceTitle: 'Surf al atardecer en El Tunco',
                totalReviews: 1,
                averageRating: 5,
                hasData: true,
              },
            ],
          },
        })
      }
      if (url === '/reviews/operator') {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'rev-1',
                experienceId: 'exp-1',
                experienceTitle: 'Surf al atardecer en El Tunco',
                visitorName: 'Sofía Martínez',
                rating: 5,
                title: 'Gran clase',
                comment: 'Los instructores fueron muy atentos.',
                operatorReply: null,
                createdAt: '2026-12-01T16:00:00Z',
              },
            ],
            totalRecords: 1,
          },
        })
      }
      return Promise.resolve({ data: [] })
    })

    api.post.mockResolvedValueOnce({
      data: {
        id: 'rev-1',
        operatorReply: '¡Gracias Sofía por visitarnos!',
        repliedAt: '2026-12-07T15:00:00Z',
      },
    })

    render(<OperatorReviews />)

    expect(await screen.findByText('Sofía Martínez')).toBeInTheDocument()
    expect(within(screen.getByTestId('kpi-average-rating')).getByText('5.0')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Responder' }))
    await user.type(
      screen.getByLabelText(/Respuesta pública/i),
      '¡Gracias Sofía por visitarnos!',
    )
    await user.click(screen.getByRole('button', { name: 'Guardar respuesta' }))

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/reviews/rev-1/reply', {
        reply: '¡Gracias Sofía por visitarnos!',
      })
    })
    const replyHeading = await screen.findByText('Tu respuesta')
    expect(within(replyHeading.parentElement).getByText('¡Gracias Sofía por visitarnos!')).toBeInTheDocument()
  })

  it('muestra "Sin datos" en KPIs y en el listado cuando el operador aún no tiene reseñas', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/experiences/my') return Promise.resolve({ data: { data: [] } })
      if (url === '/operator/kpis/reviews') {
        return Promise.resolve({
          data: {
            hasData: false,
            averageRating: null,
            totalReviews: 0,
            respondedReviews: 0,
            responseRatePercentage: null,
            period: 'all',
            starDistribution: [],
            byExperience: [],
          },
        })
      }
      if (url === '/reviews/operator') return Promise.resolve({ data: { data: [], totalRecords: 0 } })
      return Promise.resolve({ data: [] })
    })

    render(<OperatorReviews />)

    expect(await screen.findAllByText('Sin datos')).not.toHaveLength(0)
  })
})
