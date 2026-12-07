//PANEL DE RESUMEN OPERADOR
import OperatorAttendanceCharts from '../../components/operator/OperatorAttendanceCharts.jsx'
import OperatorReviewKpis from '../../components/operator/OperatorReviewKpis.jsx'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import { BarChart, ChartCard, DonutChart, LineChart } from '../../components/operator/Charts.jsx'
import CuposCalendar from '../../components/operator/CuposCalendar.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { extractApiError, getMyExperiences } from '../../lib/catalogApi.js'
import { formatCurrency, formatDuration } from '../../lib/formatters.js'
import { noDataLabel } from '../../lib/reviewsApi.js'
import {
  cancellationShare,
  dayRangeLabel,
  lastDays,
  monthlyCumulative,
  occupancy as computeOccupancy,
  reservationsByDay,
} from '../../lib/operatorMetrics.js'
import { getDisplayName } from '../../lib/userMenu.js'

// Las estadísticas, los gráficos, el calendario y las próximas reservas se muestran en cero:
// los datos procesados (API de reportes) los conecta otra persona del equipo. Aquí solo se
// listan las experiencias del operador.
const noReservations = []
const noAvailability = []

function OperatorDashboard() {
  const { user } = useAuth()
  const [showStatistics, setShowStatistics] = useState(true)
  const [calendarDate, setCalendarDate] = useState('')
  const [experiences, setExperiences] = useState([])
  const [reviewKpis, setReviewKpis] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  const handleReviewKpisLoaded = useCallback((loaded) => {
    setReviewKpis(loaded)
  }, [])

  useEffect(() => {
    let cancelled = false
    getMyExperiences({ pageNumber: 1, pageSize: 100 })
      .then((response) => {
        if (!cancelled) setExperiences(response?.data ?? [])
      })
      .catch((error) => {
        if (!cancelled) setErrorMessage(extractApiError(error, 'No se pudieron cargar tus experiencias.').message)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const week = lastDays(7)
  const dailyReservations = reservationsByDay(noReservations, week)
  const dailyRevenue = week.map((day) => ({ label: day.label, value: 0 }))
  const occupancyData = computeOccupancy(noAvailability)
  const cancellations = cancellationShare(noReservations)
  const evolution = monthlyCumulative(noReservations, 6)
  const monthName = new Intl.DateTimeFormat('es-SV', { month: 'long', year: 'numeric' }).format(new Date())

  const ratingValue =
    reviewKpis?.hasData && reviewKpis.averageRating !== null
      ? `${reviewKpis.averageRating.toFixed(1)} / 5`
      : noDataLabel

  const ratingDetail = reviewKpis?.hasData
    ? `${reviewKpis.totalReviews} ${reviewKpis.totalReviews === 1 ? 'reseña de viajeros' : 'reseñas de viajeros'}`
    : 'Sin reseñas registradas en tu negocio'

  const stats = [
    { label: 'Reservas registradas', value: '0', detail: '0 confirmadas · 0 pendientes · 0 canceladas' },
    { label: 'Ingresos confirmados', value: formatCurrency(0), detail: '0 viajeros confirmados o atendidos' },
    { label: 'Ocupación', value: '0%', detail: '0 cupos asignados de 0' },
    { label: 'Valoración', value: ratingValue, detail: ratingDetail },
  ]

  const calendarMonth = { year: new Date().getFullYear(), month: new Date().getMonth() }

  return (
    <div className="space-y-7 lg:space-y-9">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">Resumen</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Hola, {getDisplayName(user)}. Aquí tienes la actividad de tu negocio.
          </p>
        </div>
        <button
          type="button"
          aria-expanded={showStatistics}
          aria-controls="operator-statistics"
          onClick={() => setShowStatistics((visible) => !visible)}
          className="rounded-full border border-black/15 bg-white px-4 py-2.5 text-sm font-bold text-brand transition hover:border-brand hover:bg-info-soft"
        >
          {showStatistics ? 'Ocultar estadísticas' : 'Mostrar estadísticas'}
        </button>
      </header>

      {errorMessage && (
        <FloatingNotice key={errorMessage} tone="error">
          {errorMessage}
        </FloatingNotice>
      )}

      <section
        id="operator-statistics"
        aria-label="Estadísticas del negocio"
        hidden={!showStatistics}
        className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4"
      >
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="flex min-h-40 flex-col justify-between rounded-2xl border border-black/10 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6"
          >
            <p className="text-sm font-medium text-muted">{stat.label}</p>
            <p className="my-4 text-3xl font-extrabold tracking-tight text-ink">{stat.value}</p>
            <p className="text-xs leading-5 text-muted">{stat.detail}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="operator-calendar-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="operator-calendar-title" className="text-lg font-bold text-ink">
            Disponibilidad
          </h2>
          <Link to="/operador/cupos" className="text-sm font-semibold text-brand hover:text-brand-dark">
            Editar cupos →
          </Link>
        </div>
        <CuposCalendar
          rows={noAvailability}
          selectedDate={calendarDate}
          onSelect={setCalendarDate}
          initialMonth={calendarMonth}
        />
      </section>

      <section aria-labelledby="operator-charts-title" className="space-y-4">
        <h2 id="operator-charts-title" className="text-lg font-bold capitalize text-ink">
          Gráficos · {monthName}
        </h2>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <ChartCard
            title="Reservas por día"
            subtitle="0 reservas en los últimos 7 días"
            badge={dayRangeLabel(week)}
          >
            <BarChart data={dailyReservations} label="Reservas por día" />
          </ChartCard>
          <ChartCard title="Ingresos por día" subtitle={`Total semanal: ${formatCurrency(0)}`} badge="USD">
            <BarChart data={dailyRevenue} label="Ingresos por día" format={(value) => `$${value}`} />
          </ChartCard>
          <ChartCard
            title="Ocupación"
            subtitle={`${occupancyData.assigned} cupos asignados de ${occupancyData.total}`}
            badge={`${occupancyData.percent}%`}
          >
            <DonutChart
              percent={occupancyData.percent}
              caption="ocupación"
              items={[
                { label: 'Asignados', value: occupancyData.assigned, color: '#087e9a' },
                { label: 'Disponibles', value: occupancyData.free, color: '#dfe8eb' },
              ]}
            />
          </ChartCard>
          <div className="md:col-span-2 xl:col-span-2">
            <ChartCard title="Evolución de reservas" subtitle="Reservas acumuladas · últimos 6 meses" badge="Histórico">
              <LineChart data={evolution} label="Evolución de reservas acumuladas" />
            </ChartCard>
          </div>
          <ChartCard
            title="Reservas canceladas"
            subtitle={`${cancellations.canceled} de ${cancellations.total} reservas se cancelaron`}
            badge={`${cancellations.percent}%`}
          >
            <DonutChart
              percent={cancellations.percent}
              caption="canceladas"
              accent="#9a641f"
              items={[
                { label: 'Canceladas', value: cancellations.canceled, color: '#9a641f' },
                { label: 'Realizadas o vigentes', value: cancellations.kept, color: '#dfe8eb' },
              ]}
            />
          </ChartCard>
        </div>
        <OperatorReviewKpis
          experiences={experiences}
          onKpisLoaded={handleReviewKpisLoaded}
        />
        <OperatorAttendanceCharts />
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-ink">Próximas reservas</h2>
              <p className="mt-1 text-sm text-muted">Actividad registrada de tus viajeros.</p>
            </div>
            <Link to="/operador/reservas" className="text-sm font-semibold text-brand hover:text-brand-dark">
              Ver historial
            </Link>
          </div>
          <p className="mt-5 rounded-xl border border-dashed border-black/15 p-5 text-sm text-muted">
            Aún no tienes reservas registradas.
          </p>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-ink">Mis experiencias</h2>
              <p className="mt-1 text-sm text-muted">Gestiona tus actividades publicadas.</p>
            </div>
            <Link to="/operador/experiencias" className="text-sm font-semibold text-brand hover:text-brand-dark">
              Ver todas
            </Link>
          </div>
          {experiences.length ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {experiences.slice(0, 2).map((experience) => (
                <article
                  key={experience.id}
                  className="flex min-w-0 items-center gap-4 rounded-xl border border-black/10 bg-canvas p-4"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-info-soft text-2xl" aria-hidden="true">
                    ✨
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{experience.title}</p>
                    <p className="mt-1 text-xs leading-5 text-muted">
                      {experience.municipalityName}, {experience.departmentName} ·{' '}
                      {formatCurrency(experience.price, experience.currency)} por persona
                      {experience.durationMinutes ? ` · ${formatDuration(experience.durationMinutes)}` : ''}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-dashed border-black/15 p-5 text-sm text-muted">
              Aún no has creado experiencias.
            </p>
          )}
          <Link
            to="/operador/experiencias/nueva"
            className="mt-5 flex min-h-12 items-center justify-center rounded-xl border border-black/15 px-4 text-sm font-semibold text-brand transition hover:border-brand hover:bg-info-soft"
          >
            + Agregar experiencia
          </Link>
        </section>
      </div>
    </div>
  )
}

export default OperatorDashboard
