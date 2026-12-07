import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../../config/axios.js'
import ActivityReservations from './ActivityReservations.jsx'

vi.mock('../../config/axios.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

const sampleReservations = [
  {
    id: 'res-completed',
    reservationCode: 'RSV-2026-COMP01',
    experienceId: 'exp-1',
    experienceTitle: 'Surf al atardecer en El Tunco',
    experienceSlug: 'surf-el-tunco',
    activityDate: '2026-11-10',
    startTime: '09:00',
    endTime: '11:00',
    peopleCount: 2,
    unitPrice: 45,
    total: 90,
    currency: 'USD',
    status: 'COMPLETADA',
    paymentStatus: 'PAGADO_DEMO',
    history: [],
  },
  {
    id: 'res-already-reviewed',
    reservationCode: 'RSV-2026-COMP02',
    experienceId: 'exp-2',
    experienceTitle: 'Ruta del café en Apaneca',
    experienceSlug: 'ruta-cafe-apaneca',
    activityDate: '2026-11-01',
    startTime: '10:00',
    endTime: '12:00',
    peopleCount: 1,
    unitPrice: 30,
    total: 30,
    currency: 'USD',
    status: 'COMPLETADA',
    paymentStatus: 'PAGADO_DEMO',
    history: [],
  },
  {
    id: 'res-cancelled',
    reservationCode: 'RSV-2026-CANC03',
    experienceId: 'exp-1',
    experienceTitle: 'Surf al atardecer en El Tunco',
    experienceSlug: 'surf-el-tunco',
    activityDate: '2026-11-15',
    startTime: '15:00',
    peopleCount: 1,
    unitPrice: 45,
    total: 45,
    currency: 'USD',
    status: 'CANCELADA',
    paymentStatus: 'REEMBOLSADO_DEMO',
    history: [],
  },
  {
    id: 'res-confirmed-past',
    reservationCode: 'RSV-2026-PAST04',
    experienceId: 'exp-1',
    experienceTitle: 'Surf al atardecer en El Tunco',
    experienceSlug: 'surf-el-tunco',
    activityDate: '2025-05-10',
    startTime: '09:00',
    endTime: '11:00',
    peopleCount: 2,
    unitPrice: 45,
    total: 90,
    currency: 'USD',
    status: 'CONFIRMADA',
    paymentStatus: 'PAGADO_DEMO',
    history: [],
  },
  {
    id: 'res-confirmed-future',
    reservationCode: 'RSV-2026-FUT05',
    experienceId: 'exp-1',
    experienceTitle: 'Surf al atardecer en El Tunco',
    experienceSlug: 'surf-el-tunco',
    activityDate: '2099-12-20',
    startTime: '09:00',
    endTime: '11:00',
    peopleCount: 1,
    unitPrice: 45,
    total: 45,
    currency: 'USD',
    status: 'CONFIRMADA',
    paymentStatus: 'PAGADO_DEMO',
    history: [],
  },
]

beforeEach(() => {
  vi.clearAllMocks()
  api.get.mockImplementation((url) => {
    if (url === '/reservations/my') {
      return Promise.resolve({ data: { data: sampleReservations, totalRecords: 3 } })
    }
    if (url === '/reviews/my') {
      return Promise.resolve({
        data: [
          {
            id: 'rev-existing',
            reservationId: 'res-already-reviewed',
            experienceId: 'exp-2',
            rating: 4,
            title: 'Muy buen tour',
            comment: 'Excelente degustación de café.',
            operatorReply: '¡Gracias por visitarnos!',
            createdAt: '2026-11-02T15:00:00Z',
          },
        ],
      })
    }
    return Promise.resolve({ data: [] })
  })
})

afterEach(() => {
  cleanup()
})

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/turista/mi-actividad/reservas']}>
      <ActivityReservations />
    </MemoryRouter>,
  )
}

describe('ActivityReservations — creación de reseñas (RF-V08 / RN-10)', () => {
  it('muestra el botón Calificar experiencia solo en reservas COMPLETADAS sin reseña previa y muestra reseñas existentes', async () => {
    renderPage()

    expect(await screen.findByText('RSV-2026-COMP01')).toBeInTheDocument()

    // Dos reservas elegibles: COMPLETADA sin reseña (res-completed) + CONFIRMADA ya finalizada (res-confirmed-past)
    // Ni la CANCELADA, ni la ya reseñada, ni la CONFIRMADA futura muestran el botón.
    const reviewButtons = screen.getAllByRole('button', { name: /Calificar experiencia/i })
    expect(reviewButtons).toHaveLength(2)

    // Solo la CONFIRMADA futura ofrece "Cancelar reserva"
    expect(screen.getAllByRole('button', { name: /Cancelar reserva/i })).toHaveLength(1)

    // La reserva ya reseñada muestra su valoración y la respuesta del operador
    const reviewedBox = screen.getByTestId('reservation-review-res-already-reviewed')
    expect(within(reviewedBox).getByText('Muy buen tour')).toBeInTheDocument()
    expect(within(reviewedBox).getByText('¡Gracias por visitarnos!')).toBeInTheDocument()
  })

  it('valida calificación obligatoria en el modal y publica la reseña actualizando la tarjeta', async () => {
    const user = userEvent.setup()

    api.post.mockResolvedValueOnce({
      data: {
        id: 'rev-new',
        reservationId: 'res-completed',
        experienceId: 'exp-1',
        rating: 5,
        title: 'Inolvidable',
        comment: 'Olas increíbles y excelente instructor.',
        operatorReply: null,
        createdAt: '2026-12-07T16:00:00Z',
      },
    })

    renderPage()

    const reviewButtons = await screen.findAllByRole('button', { name: /Calificar experiencia/i })
    await user.click(reviewButtons[0])

    const dialog = screen.getByRole('dialog', { name: /Calificar experiencia/i })

    // Intentar enviar sin seleccionar estrellas -> muestra error inline
    await user.click(within(dialog).getByRole('button', { name: /Publicar reseña/i }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent(/Selecciona una calificación/i)
    expect(api.post).not.toHaveBeenCalled()

    // Seleccionar 5 estrellas, llenar título y comentario y enviar
    await user.click(within(dialog).getByRole('radio', { name: /5 estrellas/i }))
    await user.type(within(dialog).getByLabelText(/Título de tu reseña/i), 'Inolvidable')
    await user.type(
      within(dialog).getByLabelText(/Cuéntanos cómo te fue/i),
      'Olas increíbles y excelente instructor.',
    )
    await user.click(within(dialog).getByRole('button', { name: /Publicar reseña/i }))

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/reservations/res-completed/reviews', {
        rating: 5,
        title: 'Inolvidable',
        comment: 'Olas increíbles y excelente instructor.',
      })
    })

    // Modal cerrado, queda 1 botón (el de la reserva confirmada vencida) y se muestra la valoración creada
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(screen.getAllByRole('button', { name: /Calificar experiencia/i })).toHaveLength(1)

    const createdBox = screen.getByTestId('reservation-review-res-completed')
    expect(within(createdBox).getByText('Inolvidable')).toBeInTheDocument()
    expect(within(createdBox).getByText('Olas increíbles y excelente instructor.')).toBeInTheDocument()
  })
})
