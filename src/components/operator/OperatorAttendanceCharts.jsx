import { useEffect, useState } from 'react'
import {
  getOperatorAttendanceReport,
  normalizeAttendanceReport,
} from '../../lib/operatorReports.js'
import { ChartCard } from './Charts.jsx'

const granularityOptions = [
  { value: 'day', label: 'Día' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
]

const periodOptions = [
  { value: '7d', label: 'Últimos 7 días' },
  { value: '30d', label: 'Últimos 30 días' },
  { value: '90d', label: 'Últimos 3 meses' },
  { value: '1y', label: 'Último año' },
]

export default function OperatorAttendanceCharts({
  initialData = null,
  fetchReport = getOperatorAttendanceReport,
}) {
  const [granularity, setGranularity] = useState('day')
  const [period, setPeriod] = useState('30d')
  const [fetchedReport, setFetchedReport] = useState(null)
  const [loading, setLoading] = useState(!initialData)
  const [error, setError] = useState('')

  useEffect(() => {
    if (initialData) return undefined

    let active = true

    Promise.resolve().then(() => {
      if (!active) return
      setLoading(true)
      setError('')
    })

    fetchReport({ granularity, period })
      .then((data) => {
        if (!active) return
        setFetchedReport(data)
      })
      .catch(() => {
        if (!active) return
        setError('No se pudieron cargar los datos de afluencia.')
        setFetchedReport(normalizeAttendanceReport(null))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [granularity, period, initialData, fetchReport])

  const report = initialData
    ? normalizeAttendanceReport(initialData)
    : fetchedReport
  const isLoading = initialData ? false : loading

  const hasData = Boolean(
    report && (report.byDate.length > 0 || report.byExperience.length > 0),
  )
  const maxChartValue =
    report?.byDate.reduce(
      (max, item) => Math.max(max, item.reservations, item.visitors),
      0,
    ) || 1
  const maxExperienceVisitors =
    report?.byExperience.reduce(
      (max, item) => Math.max(max, item.visitors),
      0,
    ) || 1

  const granularityLabel =
    granularity === 'day' ? 'día' : granularity === 'week' ? 'semana' : 'mes'

  return (
    <div className="space-y-5 rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6">
      {/* Encabezado y controles de filtro */}
      <div className="flex flex-col gap-4 border-b border-black/10 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 id="attendance-charts-heading" className="text-base font-bold text-ink">
            Afluencia y fechas más concurridas
          </h3>
          <p className="mt-1 text-xs text-muted">
            Comportamiento de tus reservas y volumen de visitantes por experiencia.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Agrupar gráfico por"
            className="inline-flex rounded-xl border border-black/10 bg-canvas p-1"
          >
            {granularityOptions.map((option) => {
              const isSelected = granularity === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setGranularity(option.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-[#087e9a] text-white shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-muted">
            <span className="sr-only">Filtrar por período</span>
            <select
              aria-label="Filtrar por período"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="rounded-xl border border-black/15 bg-white px-3 py-2 text-xs font-semibold text-ink outline-none transition focus:border-brand"
            >
              {periodOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Estado de carga */}
      {isLoading && (
        <div
          className="flex min-h-[200px] items-center justify-center text-sm text-muted"
          role="status"
        >
          Cargando métricas de afluencia...
        </div>
      )}

      {/* Mensaje de error si la API aún no responde */}
      {!isLoading && error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      {/* Estado vacío */}
      {!isLoading && !hasData && (
        <div
          data-testid="attendance-empty-state"
          className="flex flex-col items-center justify-center rounded-xl border border-dashed border-black/15 bg-canvas px-4 py-10 text-center"
        >
          <p className="text-sm font-bold text-ink">
            Sin datos de afluencia en este período
          </p>
          <p className="mt-1 max-w-md text-xs text-muted">
            Aún no se registran reservas ni visitantes para el rango seleccionado. Prueba ampliando el filtro de período.
          </p>
        </div>
      )}

      {/* Gráficos de afluencia */}
      {!isLoading && hasData && (
        <div className="space-y-6">
          {/* KPIs rápidos */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-black/10 bg-canvas p-4">
              <p className="text-xs font-medium text-muted">Total de reservas</p>
              <p className="mt-1 text-2xl font-extrabold text-ink">{report.totalReservations}</p>
            </div>
            <div className="rounded-xl border border-black/10 bg-canvas p-4">
              <p className="text-xs font-medium text-muted">Volumen de visitantes</p>
              <p className="mt-1 text-2xl font-extrabold text-ink">{report.totalVisitors}</p>
            </div>
            <div className="rounded-xl border border-black/10 bg-info-soft p-4">
              <p className="text-xs font-semibold text-brand">Fechas más concurridas</p>
              <p className="mt-1 text-sm font-bold text-ink">
                {report.peakDates.length > 0 ? report.peakDates.join(', ') : '—'}
              </p>
            </div>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            {/* Gráfico 1: Reservas y visitantes por fecha */}
            <ChartCard
              title={`Reservas y visitantes por ${granularityLabel}`}
              subtitle="Las fechas pico se resaltan automáticamente"
              badge={report.peakDates[0] ? `Pico: ${report.peakDates[0]}` : undefined}
            >
              <div className="mb-3 flex items-center gap-4 text-xs text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#087e9a]" /> Reservas
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#9a641f]" /> Visitantes (fecha pico)
                </span>
              </div>

              <div className="overflow-x-auto pb-1">
                <div
                  role="img"
                  aria-label="Gráfico de barras de reservas y visitantes por fecha"
                  className="flex min-w-[280px] items-end gap-2.5 rounded-xl border border-black/10 bg-canvas px-3 pt-7 pb-3"
                >
                  {report.byDate.map((item) => {
                    const isPeak = report.peakDates.includes(item.label)
                    const reservationHeight = Math.max(
                      8,
                      Math.round((item.reservations / maxChartValue) * 130),
                    )
                    const visitorHeight = Math.max(
                      8,
                      Math.round((item.visitors / maxChartValue) * 130),
                    )

                    return (
                      <div
                        key={item.date || item.label}
                        data-peak={isPeak ? 'true' : 'false'}
                        className={`flex flex-1 flex-col items-center rounded-lg p-1.5 transition ${
                          isPeak ? 'bg-amber-50/90 ring-1 ring-amber-400/70' : ''
                        }`}
                      >
                        {isPeak && (
                          <span className="mb-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                            Más concurrida
                          </span>
                        )}

                        <div className="flex h-32 items-end gap-1.5">
                          <div className="flex flex-col items-center">
                            <span className="mb-1 text-[11px] font-semibold text-ink">
                              {item.reservations}
                            </span>
                            <div
                              style={{ height: `${reservationHeight}px` }}
                              className="w-4 rounded-t-md bg-[#087e9a]"
                              title={`${item.reservations} reservas`}
                            />
                          </div>
                          <div className="flex flex-col items-center">
                            <span className="mb-1 text-[11px] font-semibold text-ink">
                              {item.visitors}
                            </span>
                            <div
                              style={{ height: `${visitorHeight}px` }}
                              className={`w-4 rounded-t-md ${
                                isPeak ? 'bg-[#9a641f]' : 'bg-[#64b5c8]'
                              }`}
                              title={`${item.visitors} visitantes`}
                            />
                          </div>
                        </div>

                        <span className="mt-2 text-center text-[11px] font-medium text-muted">
                          {item.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </ChartCard>

            {/* Gráfico 2: Volumen por experiencia o instalación */}
            <ChartCard
              title="Volumen por experiencia o instalación"
              subtitle="Comparativa de visitantes y reservas recibidas"
              badge={`${report.byExperience.length} experiencias`}
            >
              <ul className="space-y-3">
                {report.byExperience.map((exp) => {
                  const widthPct = Math.max(
                    6,
                    Math.round((exp.visitors / maxExperienceVisitors) * 100),
                  )
                  return (
                    <li
                      key={exp.id}
                      className="rounded-xl border border-black/10 bg-canvas p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-ink">{exp.name}</span>
                        <span className="font-medium text-muted">
                          {exp.visitors} visitantes · {exp.reservations} reservas
                        </span>
                      </div>
                      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#dfe8eb]">
                        <div
                          style={{ width: `${widthPct}%` }}
                          className="h-full rounded-full bg-[#087e9a] transition-all"
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </ChartCard>
          </div>
        </div>
      )}
    </div>
  )
}
