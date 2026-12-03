import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import OperatorAttendanceCharts from './OperatorAttendanceCharts.jsx'
import { normalizeAttendanceReport } from '../lib/operatorReports.js'

afterEach(() => {
  cleanup()
})

const sampleRawReport = {
  byDate: [
    { date: '2026-12-01', label: '01 Dic', reservations: 4, visitors: 12 },
    { date: '2026-12-02', label: '02 Dic', reservations: 9, visitors: 28 },
    { date: '2026-12-03', label: '03 Dic', reservations: 5, visitors: 14 },
  ],
  byExperience: [
    { id: 'exp-1', name: 'Tour Volcán Ilamatepec', reservations: 11, visitors: 34 },
    { id: 'exp-2', name: 'Clases de Surf El Tunco', reservations: 7, visitors: 20 },
  ],
}

describe('OperatorAttendanceCharts (HU-22)', () => {
  it('renderiza gráficos de reservas, volumen por experiencia y destaca las fechas más concurridas', () => {
    render(<OperatorAttendanceCharts initialData={sampleRawReport} />)

    expect(
      screen.getByRole('heading', { name: /Afluencia y fechas más concurridas/i }),
    ).toBeInTheDocument()

    // Totales consistentes con los datos del reporte
    expect(screen.getByText('18')).toBeInTheDocument() // total reservas (4+9+5)
    expect(screen.getByText('54')).toBeInTheDocument() // total visitantes (12+28+14)

    // Destaca la fecha más concurrida (02 Dic)
    expect(screen.getByText('Más concurrida')).toBeInTheDocument()
    expect(screen.getAllByText('02 Dic').length).toBeGreaterThanOrEqual(1)

    // Muestra volumen por instalación/experiencia
    expect(screen.getByText('Tour Volcán Ilamatepec')).toBeInTheDocument()
    expect(screen.getByText(/34 visitantes · 11 reservas/i)).toBeInTheDocument()
  })

  it('permite cambiar entre día, semana y mes y filtrar por período', async () => {
    const user = userEvent.setup()
    const mockFetch = vi.fn().mockResolvedValue(normalizeAttendanceReport(sampleRawReport))

    render(<OperatorAttendanceCharts fetchReport={mockFetch} />)

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith({ granularity: 'day', period: '30d' })
    })

    await user.click(screen.getByRole('button', { name: 'Semana' }))
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith({ granularity: 'week', period: '30d' })
    })

    await user.click(screen.getByRole('button', { name: 'Mes' }))
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith({ granularity: 'month', period: '30d' })
    })

    await user.selectOptions(screen.getByLabelText(/Filtrar por período/i), '7d')
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith({ granularity: 'month', period: '7d' })
    })
  })

  it('muestra un estado vacío cuando no hay datos', () => {
    render(<OperatorAttendanceCharts initialData={{ byDate: [], byExperience: [] }} />)

    expect(screen.getByTestId('attendance-empty-state')).toBeInTheDocument()
    expect(
      screen.getByText(/Sin datos de afluencia en este período/i),
    ).toBeInTheDocument()
  })
})