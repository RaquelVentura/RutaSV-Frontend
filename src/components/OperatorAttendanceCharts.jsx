import { useEffect, useState } from 'react'
import {
  getOperatorAttendanceReport,
  normalizeAttendanceReport,
} from '../lib/operatorReports.js'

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

  return (
    <section
      aria-labelledby="attendance-charts-heading"
      className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
    >
      {/* Encabezado y controles de filtro */}
      <div className="flex flex-col gap-4 border-b border-stone-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="attendance-charts-heading" className="text-lg font-bold text-stone-900">
            Afluencia y fechas más concurridas
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Visualiza el comportamiento de tus reservas y el volumen de visitantes por experiencia.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Selector de agrupación: Día / Semana / Mes */}
          <div
            role="group"
            aria-label="Agrupar gráfico por"
            className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1"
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
                      ? 'bg-[#087E9A] text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          {/* Filtro por período */}
          <label className="flex items-center gap-2 text-xs font-medium text-stone-600">
            <span className="sr-only">Filtrar por período</span>
            <select
              aria-label="Filtrar por período"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 outline-none transition focus:border-[#087E9A] focus:ring-2 focus:ring-cyan-50"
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
        <div className="flex min-h-[240px] items-center justify-center text-sm text-stone-500" role="status">
          Cargando métricas de afluencia...
        </div>
      )}

      {/* Mensaje de error si falla la petición */}
      {!isLoading && error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* Estado vacío cuando no hay datos */}
      {!isLoading && !hasData && (
        <div
          data-testid="attendance-empty-state"
          className="my-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-stone-50 px-4 py-12 text-center"
        >
          <p className="text-base font-semibold text-stone-800">
            Sin datos de afluencia en este período
          </p>
          <p className="mt-1 max-w-md text-sm text-stone-500">
            Aún no se registran reservas ni visitantes para el rango seleccionado. Prueba ampliando el filtro de período.
          </p>
        </div>
      )}

      {/* Gráficos principales y resumen */}
      {!isLoading && hasData && (
        <div className="mt-6 space-y-8">
          {/* Tarjetas resumen + fechas más concurridas */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-4">
              <p className="text-xs font-medium text-stone-500">Total de reservas</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{report.totalReservations}</p>
            </div>
            <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-4">
              <p className="text-xs font-medium text-stone-500">Volumen de visitantes</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{report.totalVisitors}</p>
            </div>
            <div className="rounded-xl border border-cyan-100 bg-cyan-50/50 p-4">
              <p className="text-xs font-semibold text-[#087E9A]">Fechas más concurridas</p>
              <p className="mt-1 text-sm font-bold text-cyan-950">
                {report.peakDates.length > 0 ? report.peakDates.join(', ') : '—'}
              </p>
            </div>
          </div>

          {/* Gráfico 1: Reservas y visitantes por fecha */}
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-stone-800">
                Reservas y visitantes por {granularity === 'day' ? 'día' : granularity === 'week' ? 'semana' : 'mes'}
              </h3>
              <div className="flex items-center gap-4 text-xs text-stone-600">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#087E9A]" /> Reservas
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> Visitantes (fecha pico)
                </span>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div
                role="img"
                aria-label="Gráfico de barras de reservas y visitantes por fecha"
                className="flex min-w-[320px] items-end gap-3 rounded-xl border border-stone-100 bg-stone-50/40 px-4 pt-8 pb-4"
              >
                {report.byDate.map((item) => {
                  const isPeak = report.peakDates.includes(item.label)
                  const reservationHeight = Math.max(
                    8,
                    Math.round((item.reservations / maxChartValue) * 140),
                  )
                  const visitorHeight = Math.max(
                    8,
                    Math.round((item.visitors / maxChartValue) * 140),
                  )

                  return (
                    <div
                      key={item.date || item.label}
                      data-peak={isPeak ? 'true' : 'false'}
                      className={`flex flex-1 flex-col items-center rounded-lg p-1.5 transition ${
                        isPeak ? 'bg-amber-50/80 ring-1 ring-amber-300' : ''
                      }`}
                    >
                      {isPeak && (
                        <span className="mb-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          Más concurrida
                        </span>
                      )}

                      <div className="flex h-36 items-end gap-1.5">
                        <div className="flex flex-col items-center">
                          <span className="mb-1 text-[11px] font-semibold text-stone-700">
                            {item.reservations}
                          </span>
                          <div
                            style={{ height: `${reservationHeight}px` }}
                            className="w-4 rounded-t-md bg-[#087E9A] sm:w-5"
                            title={`${item.reservations} reservas`}
                          />
                        </div>
                        <div className="flex flex-col items-center">
                          <span className="mb-1 text-[11px] font-semibold text-stone-700">
                            {item.visitors}
                          </span>
                          <div
                            style={{ height: `${visitorHeight}px` }}
                            className={`w-4 rounded-t-md sm:w-5 ${
                              isPeak ? 'bg-amber-500' : 'bg-cyan-400'
                            }`}
                            title={`${item.visitors} visitantes`}
                          />
                        </div>
                      </div>

                      <span className="mt-2 text-center text-xs font-medium text-stone-700">
                        {item.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Gráfico 2: Volumen de visitantes por instalación o experiencia */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-stone-800">
              Volumen de visitantes por instalación o experiencia
            </h3>
            <ul className="space-y-3">
              {report.byExperience.map((exp) => {
                const widthPct = Math.max(
                  6,
                  Math.round((exp.visitors / maxExperienceVisitors) * 100),
                )
                return (
                  <li
                    key={exp.id}
                    className="rounded-xl border border-stone-100 bg-stone-50/50 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-stone-800">{exp.name}</span>
                      <span className="text-xs font-medium text-stone-600">
                        {exp.visitors} visitantes · {exp.reservations} reservas
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-stone-200">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full rounded-full bg-[#087E9A] transition-all"
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}
    </section>
  )
}
