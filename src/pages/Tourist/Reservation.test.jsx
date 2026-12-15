import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../../config/axios.js'
import { AuthContext } from '../../context/AuthContext.jsx'
import { findOverlappingReservations } from '../../lib/bookingConflicts.js'
import Reservation from './Reservation.jsx'

vi.mock('../../config/axios.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

const experience = { id: 'exp-1', title: 'Surf al atardecer', price: 45, currency: 'USD' }
const availability = { id: 'slot-1', date: '2026-12-20', startTime: '09:00', endTime: '12:00' }

const reservation = (overrides) => ({
  id: 'r1',
  experienceTitle: 'Tour de café',
  activityDate: '2026-12-20',
  startTime: '10:00:00',
  endTime: '11:00:00',
  peopleCount: 2,
  status: 'CONFIRMADA',
  ...overrides,
})

function renderReservation() {
  return render(
    <AuthContext.Provider
      value={{ user: { id: 'u1', role: 'VISITANTE', name: 'Ana Pérez', email: 'ana@correo.com' }, isAuthenticated: true }}
    >
      <MemoryRouter initialEntries={[{ pathname: '/turista/reservar', state: { experience, availability, peopleCount: 2 } }]}>
        <Routes>
          <Route path="/turista/reservar" element={<Reservation />} />
          <Route path="/turista/reservar/confirmacion" element={<h1>Reserva confirmada</h1>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

function fillAndSubmit() {
  fireEvent.click(screen.getByRole('radio', { name: /paypal/i }))
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByRole('button', { name: /pagar y confirmar reserva/i }))
}

beforeEach(() => {
  vi.clearAllMocks()
  api.post.mockResolvedValue({ data: { id: 'new-1', reservationCode: 'RSV-1' } })
})

afterEach(cleanup)

describe('findOverlappingReservations', () => {
  it('detecta solo reservas activas del mismo día cuyo horario se cruza', () => {
    const found = findOverlappingReservations(
      [
        reservation({ id: 'cruza' }),
        reservation({ id: 'otro-dia', activityDate: '2026-12-21' }),
        reservation({ id: 'despues', startTime: '12:00', endTime: '13:00' }),
        reservation({ id: 'cancelada', status: 'CANCELADA' }),
        reservation({ id: 'sin-fin', startTime: '09:00', endTime: null }),
      ],
      availability,
    )
    expect(found.map((item) => item.id)).toEqual(['cruza', 'sin-fin'])
  })
})

describe('Reservation — reservas a la misma hora', () => {
  it('avisa del choque de horario y no reserva si el visitante vuelve', async () => {
    api.get.mockResolvedValue({ data: { data: [reservation()], totalPages: 1 } })
    renderReservation()
    fillAndSubmit()

    expect(await screen.findByRole('alertdialog', { name: 'Ya tienes una reserva a esa hora' })).toBeInTheDocument()
    expect(screen.getByText('Tour de café')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'No, volver' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(api.post).not.toHaveBeenCalled()
  })

  it('crea la reserva si el visitante decide continuar', async () => {
    api.get.mockResolvedValue({ data: { data: [reservation()], totalPages: 1 } })
    renderReservation()
    fillAndSubmit()

    fireEvent.click(await screen.findByRole('button', { name: 'Sí, continuar con la reserva' }))
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/reservations', expect.objectContaining({ availabilityId: 'slot-1' })))
    expect(await screen.findByRole('heading', { name: 'Reserva confirmada' })).toBeInTheDocument()
  })

  it('reserva directo cuando no hay choque de horario', async () => {
    api.get.mockResolvedValue({ data: { data: [reservation({ activityDate: '2026-12-21' })], totalPages: 1 } })
    renderReservation()
    fillAndSubmit()

    expect(await screen.findByRole('heading', { name: 'Reserva confirmada' })).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
