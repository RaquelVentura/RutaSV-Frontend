import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../../config/axios.js'
import { expandDates, planSessions } from '../../lib/slotPlanning.js'
import OperatorAvailability from './OperatorAvailability.jsx'

vi.mock('../../config/axios.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn() },
}))

const experience = {
  id: 'exp-1',
  title: 'Noche de Luces',
  price: 15,
  currency: 'USD',
  hasLimitedCapacity: true,
  maxPeople: 20,
}

const session = (overrides) => ({
  id: 's1',
  experienceId: 'exp-1',
  experienceTitle: 'Noche de Luces',
  date: '2026-12-17',
  startTime: '13:00:00',
  endTime: '23:00:00',
  totalCapacity: 20,
  reservedCapacity: 4,
  availableSpots: 16,
  status: 'ABIERTA',
  ...overrides,
})

function mockApi(sessions) {
  api.get.mockImplementation((url) => {
    if (url === '/experiences/my') return Promise.resolve({ data: { data: [experience] } })
    if (url === '/availabilities/my') return Promise.resolve({ data: sessions })
    return Promise.resolve({ data: [] })
  })
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/operador/cupos']}>
      <OperatorAvailability />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-16T10:00:00'))
  vi.clearAllMocks()
  api.post.mockResolvedValue({ data: {} })
})

afterEach(() => {
  vi.useRealTimers()
  cleanup()
})

describe('slotPlanning', () => {
  it('repite cada semana hasta la fecha indicada', () => {
    expect(expandDates(['2026-12-19', '2026-12-20'], '2026-12-31')).toEqual([
      '2026-12-19',
      '2026-12-20',
      '2026-12-26',
      '2026-12-27',
    ])
  })

  it('omite las fechas que ya tienen una sesión activa a la misma hora', () => {
    const plan = planSessions({
      selectedDates: ['2026-12-17', '2026-12-18'],
      repeatUntil: '',
      startTime: '13:00',
      existing: [session(), session({ id: 's2', date: '2026-12-18', status: 'CANCELADA' })],
    })
    expect(plan).toEqual({ toCreate: ['2026-12-18'], skipped: ['2026-12-17'] })
  })
})

describe('OperatorAvailability', () => {
  it('muestra la ocupación de los días con sesión y no deja elegir días pasados', async () => {
    mockApi([session()])
    renderPage()

    const day17 = await screen.findByRole('button', { name: /17 de diciembre, 4 de 20 cupos reservados/i })
    expect(within(day17).getByText('4/20')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /15 de diciembre/i })).toBeDisabled()
    expect(screen.getByRole('heading', { name: /Próximas sesiones/ })).toBeInTheDocument()
    expect(screen.getByText('4 de 20')).toBeInTheDocument()
  })

  it('crea una sesión por cada día elegido, repitiendo cada semana y sin duplicar', async () => {
    mockApi([session({ date: '2026-12-26', startTime: '09:00:00', endTime: '12:00:00' })])
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: /sábado, 19 de diciembre/i }))
    fireEvent.click(screen.getByRole('button', { name: /domingo, 20 de diciembre/i }))
    expect(screen.getByRole('heading', { name: '2 días seleccionados' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('checkbox', { name: 'Repetir estos días cada semana' }))
    fireEvent.change(screen.getByLabelText('Repetir hasta'), { target: { value: '2026-12-27' } })

    // El 26 ya tiene sesión a las 9:00, así que se crean 3 de las 4 fechas.
    expect(screen.getByText(/ya tiene una sesión a esa hora y se omitirá/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Crear 3 sesiones' }))

    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(3))
    const dates = api.post.mock.calls.map(([, body]) => body.date)
    expect(dates).toEqual(['2026-12-19', '2026-12-20', '2026-12-27'])
    expect(api.post).toHaveBeenCalledWith('/experiences/exp-1/availabilities', {
      date: '2026-12-19',
      startTime: '09:00',
      endTime: '12:00',
      totalCapacity: 20,
    })
  })

  it('separa las sesiones próximas, pasadas y canceladas', async () => {
    mockApi([
      session(),
      session({ id: 's-old', date: '2026-12-10' }),
      session({ id: 's-x', date: '2026-12-22', status: 'CANCELADA' }),
    ])
    renderPage()

    expect(await screen.findByRole('heading', { name: /Próximas sesiones/ })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').filter((li) => li.textContent.includes('Bloquear'))).toHaveLength(1)

    fireEvent.click(screen.getByRole('tab', { name: 'Canceladas' }))
    expect(screen.getByRole('heading', { name: /Sesiones canceladas/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Bloquear' })).not.toBeInTheDocument()
  })
})
