import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { noDataLabel, normalizeOperatorReviewKpis } from '../../lib/reviewsApi.js'
import OperatorReviewKpis from './OperatorReviewKpis.jsx'

afterEach(() => {
  cleanup()
})

const sampleExperiences = [
  { id: 'exp-1', title: 'Surf al atardecer en El Tunco' },
  { id: 'exp-2', title: 'Ruta del café en Apaneca' },
]

const sampleKpis = {
  hasData: true,
  averageRating: 4.5,
  totalReviews: 4,
  respondedReviews: 3,
  responseRatePercentage: 75,
  period: 'all',
  experienceId: null,
  experienceTitle: null,
  starDistribution: [
    { stars: 5, count: 2, percentage: 50 },
    { stars: 4, count: 2, percentage: 50 },
    { stars: 3, count: 0, percentage: 0 },
    { stars: 2, count: 0, percentage: 0 },
    { stars: 1, count: 0, percentage: 0 },
  ],
  byExperience: [
    {
      experienceId: 'exp-1',
      experienceTitle: 'Surf al atardecer en El Tunco',
      totalReviews: 4,
      averageRating: 4.5,
      hasData: true,
    },
    {
      experienceId: 'exp-2',
      experienceTitle: 'Ruta del café en Apaneca',
      totalReviews: 0,
      averageRating: null,
      hasData: false,
    },
  ],
}

const emptyKpis = {
  hasData: false,
  averageRating: null,
  totalReviews: 0,
  respondedReviews: 0,
  responseRatePercentage: null,
  period: 'all',
  starDistribution: [
    { stars: 5, count: 0, percentage: 0 },
    { stars: 4, count: 0, percentage: 0 },
    { stars: 3, count: 0, percentage: 0 },
    { stars: 2, count: 0, percentage: 0 },
    { stars: 1, count: 0, percentage: 0 },
  ],
  byExperience: [
    {
      experienceId: 'exp-1',
      experienceTitle: 'Surf al atardecer en El Tunco',
      totalReviews: 0,
      averageRating: null,
      hasData: false,
    },
  ],
}

describe('OperatorReviewKpis (KPIs de calificaciones y reseñas)', () => {
  it('muestra calificación promedio, total de reseñas y distribución por estrellas (Criterio 1)', () => {
    render(
      <OperatorReviewKpis
        experiences={sampleExperiences}
        initialData={sampleKpis}
      />,
    )

    expect(
      screen.getByRole('heading', { name: /KPIs de calificaciones y reseñas/i }),
    ).toBeInTheDocument()

    const avgCard = screen.getByTestId('kpi-average-rating')
    expect(within(avgCard).getByText('4.5')).toBeInTheDocument()
    expect(within(avgCard).getByText('Excelente')).toBeInTheDocument()

    const totalCard = screen.getByTestId('kpi-total-reviews')
    expect(within(totalCard).getByText('4')).toBeInTheDocument()
    expect(within(totalCard).getByText(/reseñas visibles/i)).toBeInTheDocument()

    const responseCard = screen.getByTestId('kpi-response-rate')
    expect(within(responseCard).getByText('75%')).toBeInTheDocument()

    const star5Row = screen.getByTestId('star-row-5')
    expect(within(star5Row).getByText('2')).toBeInTheDocument()
    expect(within(star5Row).getByText(/50%/)).toBeInTheDocument()

    const star4Row = screen.getByTestId('star-row-4')
    expect(within(star4Row).getByText('2')).toBeInTheDocument()

    // Experiencia sin reseñas dentro del desglose muestra "Sin datos" y no un 0
    const breakdown = screen.getByTestId('kpi-experience-breakdown')
    expect(within(breakdown).getByText('Ruta del café en Apaneca')).toBeInTheDocument()
    expect(within(breakdown).getAllByText(noDataLabel).length).toBeGreaterThanOrEqual(1)
  })

  it('permite filtrar por experiencia y por periodo incluyendo rango personalizado (Criterio 2)', async () => {
    const user = userEvent.setup()
    const mockFetch = vi.fn().mockResolvedValue(normalizeOperatorReviewKpis(sampleKpis))

    render(
      <OperatorReviewKpis
        experiences={sampleExperiences}
        fetchKpis={mockFetch}
      />,
    )

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith({
        experienceId: undefined,
        period: 'all',
        from: undefined,
        to: undefined,
      })
    })

    await user.selectOptions(screen.getByLabelText(/Filtrar por experiencia/i), 'exp-1')
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith({
        experienceId: 'exp-1',
        period: 'all',
        from: undefined,
        to: undefined,
      })
    })

    await user.selectOptions(screen.getByLabelText(/Filtrar por periodo/i), '30d')
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith({
        experienceId: 'exp-1',
        period: '30d',
        from: undefined,
        to: undefined,
      })
    })

    await user.selectOptions(screen.getByLabelText(/Filtrar por periodo/i), 'custom')
    const fromInput = screen.getByLabelText(/Fecha inicial del periodo/i)
    const toInput = screen.getByLabelText(/Fecha final del periodo/i)

    await user.type(fromInput, '2026-11-01')
    await user.type(toInput, '2026-11-30')

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith({
        experienceId: 'exp-1',
        period: 'custom',
        from: '2026-11-01',
        to: '2026-11-30',
      })
    })
  })

  it('muestra "Sin datos" y NO un cero cuando no hay reseñas (Criterio 4)', () => {
    render(
      <OperatorReviewKpis
        experiences={sampleExperiences}
        initialData={emptyKpis}
      />,
    )

    const avgCard = screen.getByTestId('kpi-average-rating')
    expect(within(avgCard).getByText(noDataLabel)).toBeInTheDocument()
    expect(within(avgCard).queryByText(/^0(\.0)?$/)).not.toBeInTheDocument()

    const totalCard = screen.getByTestId('kpi-total-reviews')
    expect(within(totalCard).getByText(noDataLabel)).toBeInTheDocument()
    expect(within(totalCard).queryByText(/^0$/)).not.toBeInTheDocument()

    const responseCard = screen.getByTestId('kpi-response-rate')
    expect(within(responseCard).getByText(noDataLabel)).toBeInTheDocument()
    expect(within(responseCard).queryByText(/^0%$/)).not.toBeInTheDocument()

    const emptyState = screen.getByTestId('review-kpis-empty-state')
    expect(within(emptyState).getByText(noDataLabel)).toBeInTheDocument()
  })

  it('normaliza respuestas nulas o con 0 reseñas a hasData=false y averageRating=null', () => {
    const normalizedNull = normalizeOperatorReviewKpis(null)
    expect(normalizedNull.hasData).toBe(false)
    expect(normalizedNull.averageRating).toBeNull()

    const normalizedZero = normalizeOperatorReviewKpis({
      hasData: true,
      averageRating: 0,
      totalReviews: 0,
    })
    expect(normalizedZero.hasData).toBe(false)
    expect(normalizedZero.averageRating).toBeNull()
  })
})
