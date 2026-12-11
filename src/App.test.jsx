import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.jsx'
import api from './config/axios.js'

vi.mock('./config/axios.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@react-oauth/google', () => {
  function GoogleOAuthProvider({ children }) {
    return children
  }
  function GoogleLogin() {
    return <button type="button">Google Login</button>
  }
  return { GoogleOAuthProvider, GoogleLogin }
})

function createMockJwt(payload) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const bytes = new TextEncoder().encode(JSON.stringify(payload))
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('')
  const body = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${header}.${body}.sig`
}

function setSession(role = 'VISITANTE', emailVerified = 'true') {
  localStorage.setItem(
    'token',
    createMockJwt({
      sub: '11111111-1111-1111-1111-111111111111',
      email: `${role.toLowerCase()}@rutasv.com`,
      given_name: 'Ana',
      family_name: 'Rivera',
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': role,
      email_verified: emailVerified,
      exp: 4102444800,
    }),
  )
}

function renderApp(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  api.get.mockImplementation((url) => {
    if (url === '/categories') return Promise.resolve({ data: [{ id: 1, name: 'Playa' }] })
    if (url === '/departments') return Promise.resolve({ data: [{ id: 5, name: 'La Libertad' }] })
    if (url.includes('/municipalities')) return Promise.resolve({ data: [{ id: 16, departmentId: 5, name: 'Tamanique' }] })
    if (url === '/experiences' || url === '/experiences/my') {
      return Promise.resolve({
        data: {
          data: [
            {
              id: 'exp-1',
              slug: 'surf-el-tunco',
              title: 'Surf al atardecer en El Tunco',
              shortDescription: 'Clase de surf guiada',
              description: 'Disfruta una clase de surf en Playa El Tunco.',
              municipalityName: 'Tamanique',
              departmentName: 'La Libertad',
              latitude: 13.4926,
              longitude: -89.3831,
              price: 45,
              currency: 'USD',
              hasLimitedCapacity: true,
              minPeople: 1,
              maxPeople: 6,
              status: 'PUBLICADA',
              company: { id: 'c1', tradeName: 'Olas de El Tunco' },
              images: [{ id: 'img-1', url: 'https://example.com/1.jpg', isCover: true }],
            },
          ],
          totalRecords: 1,
          totalPages: 1,
          currentPage: 1,
          pageSize: 10,
        },
      })
    }
    if (url === '/availabilities/my') return Promise.resolve({ data: [] })
    if (url === '/refunds') return Promise.resolve({ data: [] })
    if (url === '/favorites' || url === '/favorites/ids') return Promise.resolve({ data: [] })
    if (url === '/reservations/my' || url === '/reservations/operator') {
      return Promise.resolve({
        data: {
          data: [
            {
              id: 'res-1',
              reservationCode: 'RSV-2026-ABC123',
              experienceId: 'exp-1',
              experienceTitle: 'Surf al atardecer en El Tunco',
              experienceSlug: 'surf-el-tunco',
              activityDate: '2026-12-20',
              startTime: '09:00',
              peopleCount: 2,
              unitPrice: 45,
              total: 90,
              currency: 'USD',
              source: 'WEB',
              status: 'CONFIRMADA',
              paymentStatus: 'PAGADO_DEMO',
              contactName: 'Ana Rivera',
              contactEmail: 'visitante@rutasv.com',
              history: [{ id: 'h1', newStatus: 'CONFIRMADA', notes: 'Pago demo', createdAt: '2026-11-23T10:00:00Z' }],
            },
          ],
          totalRecords: 1,
          totalPages: 1,
          currentPage: 1,
          pageSize: 20,
        },
      })
    }
    if (url === '/reservations/res-1/cancel-preview') {
      return Promise.resolve({
        data: {
          reservationId: 'res-1',
          canCancel: true,
          hoursUntilStart: 72,
          refundPercentage: 100,
          refundAmount: 90,
          currency: 'USD',
          policyDescription: 'Cancelación con 48 horas o más: corresponde reembolso del 100 %.',
        },
      })
    }
    if (url === '/companies/my') {
      return Promise.resolve({
        data: [{ id: 'c1', tradeName: 'Olas de El Tunco', contactEmail: 'hola@olas.sv', municipalityId: 16 }],
      })
    }
    return Promise.resolve({ data: [] })
  })
})

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('App — Integración end-to-end (rutas, turista, operador y admin)', () => {
  it('protege /operador para VISITANTE y permite acceso a OPERADOR mostrando métricas reales', async () => {
    setSession('VISITANTE')
    renderApp('/operador')
    expect(screen.getByRole('heading', { name: /el salvador se vive, no solo se visita/i })).toBeInTheDocument()

    cleanup()
    setSession('OPERADOR')
    renderApp('/operador')
    expect(await screen.findByRole('heading', { name: 'Resumen', level: 1 })).toBeInTheDocument()
    expect(await screen.findByText('1 confirmadas · 0 pendientes · 0 canceladas')).toBeInTheDocument()
    expect(screen.getByText(/Ana Rivera · 2 personas/)).toBeInTheDocument()
  })

  it('redirige /turista/explorar al explorador unificado bajo MainLayout', async () => {
    renderApp('/turista/explorar')
    expect(await screen.findByRole('heading', { name: /sal de la rutina/i })).toBeInTheDocument()
    expect(await screen.findByText('Surf al atardecer en El Tunco')).toBeInTheDocument()
  })

  it('permite al turista ver su historial de reservas y abrir modal de cancelación con cálculo de reembolso', async () => {
    setSession('VISITANTE')
    api.post.mockResolvedValueOnce({
      data: {
        id: 'res-1',
        reservationCode: 'RSV-2026-ABC123',
        status: 'CANCELADA',
        refund: { refundCode: 'REF-2026-999999', percentage: 100, amount: 90, status: 'EN_PROCESO' },
      },
    })

    renderApp('/turista/mi-actividad/reservas')

    expect(await screen.findByText('RSV-2026-ABC123')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar reserva' }))

    expect(await screen.findByText(/corresponde reembolso del 100 %/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar cancelación' }))

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/reservations/res-1/cancel', { reason: '' })
    })
  })

  it('permite al operador gestionar sus experiencias, reservas y configuración de empresa', async () => {
    setSession('OPERADOR')
    renderApp('/operador/experiencias')
    expect(await screen.findByText('Surf al atardecer en El Tunco')).toBeInTheDocument()

    cleanup()
    renderApp('/operador/configuracion')
    expect(await screen.findByDisplayValue('Olas de El Tunco')).toBeInTheDocument()
  })

  it('el resumen del operador muestra las actividades de hoy y el calendario se despliega a pedido', async () => {
    const now = new Date()
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const fallback = api.get.getMockImplementation()
    api.get.mockImplementation((url, config) => {
      if (url === '/availabilities/my') {
        return Promise.resolve({
          data: [
            { id: 'av-1', experienceTitle: 'Surf al atardecer en El Tunco', date: today, startTime: '16:00:00', endTime: '18:00:00', totalCapacity: 8, reservedCapacity: 3, status: 'ABIERTA' },
            { id: 'av-2', experienceTitle: 'Tour cancelado', date: today, startTime: '09:00:00', totalCapacity: 8, reservedCapacity: 0, status: 'CANCELADA' },
          ],
        })
      }
      return fallback(url, config)
    })
    setSession('OPERADOR')
    renderApp('/operador')

    const todayCard = await screen.findByRole('region', { name: 'Actividades de hoy' })
    expect(await within(todayCard).findByText('Surf al atardecer en El Tunco')).toBeInTheDocument()
    expect(within(todayCard).getByText('16:00 – 18:00')).toBeInTheDocument()
    expect(within(todayCard).getByText('3 / 8 cupos reservados')).toBeInTheDocument()
    expect(within(todayCard).queryByText('Tour cancelado')).not.toBeInTheDocument()

    const toggle = screen.getByRole('button', { name: 'Disponibilidad' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById('operator-calendar')).not.toBeVisible()
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(document.getElementById('operator-calendar')).toBeVisible()
  })

  it('el resumen del operador muestra las reservas reales de sus visitantes', async () => {
    const now = new Date()
    const iso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    const tomorrow = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))
    const fallback = api.get.getMockImplementation()
    api.get.mockImplementation((url, config) => {
      if (url === '/reservations/operator') {
        return Promise.resolve({
          data: {
            data: [
              { id: 'r-1', experienceId: 'exp-1', experienceTitle: 'Café en Apaneca', contactName: 'Ana López', activityDate: tomorrow, startTime: '09:00:00', peopleCount: 3, total: 60, status: 'CONFIRMADA', createdAt: now.toISOString() },
              { id: 'r-2', experienceId: 'exp-1', experienceTitle: 'Café en Apaneca', contactName: 'Luis Pérez', activityDate: tomorrow, startTime: '09:00:00', peopleCount: 2, total: 40, status: 'PENDIENTE', createdAt: now.toISOString() },
              { id: 'r-3', experienceId: 'exp-1', experienceTitle: 'Café en Apaneca', contactName: 'Eva Ruiz', activityDate: tomorrow, startTime: '09:00:00', peopleCount: 1, total: 20, status: 'CANCELADA', createdAt: now.toISOString() },
            ],
            totalPages: 1,
          },
        })
      }
      if (url === '/availabilities/my') {
        return Promise.resolve({
          data: [{ id: 'av-1', experienceId: 'exp-1', date: tomorrow, startTime: '09:00:00', totalCapacity: 10, availableSpots: 5, status: 'ABIERTA' }],
        })
      }
      return fallback(url, config)
    })
    setSession('OPERADOR')
    renderApp('/operador')

    expect(await screen.findByText('1 confirmadas · 1 pendientes · 1 canceladas')).toBeInTheDocument()
    expect(screen.getByText('$60.00')).toBeInTheDocument()
    expect(screen.getAllByText('50%').length).toBeGreaterThan(0)
    expect(screen.getByText('2 reservas en los últimos 7 días')).toBeInTheDocument()
    expect(screen.getByText(/Ana López · 3 personas/)).toBeInTheDocument()
    expect(screen.getByText(/Luis Pérez · 2 personas/)).toBeInTheDocument()
    expect(screen.queryByText(/Eva Ruiz/)).not.toBeInTheDocument()
  })

  it('los cupos toman el cupo y el precio de la experiencia y la plantilla pide hora de fin', async () => {
    api.post.mockResolvedValue({ data: {} })
    setSession('OPERADOR')
    renderApp('/operador/cupos')

    expect(await screen.findByText(/Cupo y precio según la experiencia: 6 cupos/)).toBeInTheDocument()
    expect(screen.queryByLabelText(/cupo total/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/precio especial/i)).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Fecha *'), { target: { value: '2026-12-20' } })
    fireEvent.click(screen.getByRole('button', { name: '+ Crear sesión' }))
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith('/experiences/exp-1/availabilities', {
        date: '2026-12-20',
        startTime: '09:00',
        endTime: '12:00',
        totalCapacity: 6,
      }),
    )

    fireEvent.change(screen.getByLabelText('Hora de fin de la plantilla'), { target: { value: '15:30' } })
    fireEvent.click(screen.getByRole('button', { name: '+ Plantilla' }))
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith('/experiences/exp-1/schedules', {
        dayOfWeek: 6,
        startTime: '09:00',
        endTime: '15:30',
        defaultCapacity: 6,
      }),
    )
  })

  it('el buscador del operador sugiere secciones y filtra sus experiencias', async () => {
    setSession('OPERADOR')
    renderApp('/operador')

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar experiencias, reservas…' }), {
      target: { value: 'cup' },
    })
    const options = screen.getAllByRole('option')
    expect(options[0]).toHaveTextContent('Ir a Cupos')

    fireEvent.mouseDown(screen.getByRole('option', { name: 'Buscar «cup» en Mis experiencias' }))
    expect(await screen.findByRole('searchbox', { name: 'Buscar mis experiencias' })).toHaveValue('cup')
  })

  it('permite al admin listar y acceder a la moderación de experiencias', async () => {
    setSession('ADMIN')
    renderApp('/admin/experiencias')
    expect(await screen.findByText('Surf al atardecer en El Tunco')).toBeInTheDocument()
    // Cada tarjeta es un enlace a su detalle de moderación.
    expect(screen.getByRole('link', { name: /Surf al atardecer en El Tunco/ })).toHaveAttribute(
      'href',
      '/admin/experiencias/exp-1',
    )
  })

  it('devuelve al admin a su inicio si intenta entrar al panel de operador', () => {
    setSession('ADMIN')
    renderApp('/operador/cupos')
    expect(screen.getByRole('heading', { name: /hola, administrador/i })).toBeInTheDocument()
  })

  it('no muestra el inicio de sesión ni el registro a quien ya tiene sesión', async () => {
    setSession('OPERADOR')
    renderApp('/login')
    expect(await screen.findByRole('heading', { name: 'Resumen', level: 1 })).toBeInTheDocument()

    cleanup()
    setSession('VISITANTE')
    renderApp('/registro')
    expect(
      screen.getByRole('heading', { name: /el salvador se vive, no solo se visita/i }),
    ).toBeInTheDocument()
  })

  it('muestra página 404 para rutas desconocidas', () => {
    renderApp('/ruta-que-no-existe')
    expect(screen.getByRole('heading', { name: /página no encontrada/i })).toBeInTheDocument()
  })
})
