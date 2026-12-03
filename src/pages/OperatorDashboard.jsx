import OperatorAttendanceCharts from '../components/OperatorAttendanceCharts.jsx'

const sections = [
  {
    title: 'Mis experiencias',
    description: 'Organiza y publica las experiencias que ofreces.',
  },
  {
    title: 'Reservas recibidas',
    description: 'Consulta las solicitudes de tus viajeros.',
  },
  {
    title: 'Calendario',
    description: 'Mantén al día la disponibilidad de tus actividades.',
  },
]

function OperatorDashboard() {
  return (
    <section aria-labelledby="operator-dashboard-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[#087E9A]">
            Área de operador
          </p>
          <h1
            id="operator-dashboard-title"
            className="mt-1 text-3xl font-bold"
          >
            Panel del operador
          </h1>
        </div>
        <span className="rounded-full bg-cyan-50 px-3 py-1 text-sm font-medium text-cyan-800">
          Vista previa
        </span>
      </div>

      <p className="mt-3 max-w-2xl text-stone-600">
        Administra tus experiencias y la actividad de tus viajeros desde un
        solo lugar.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((section) => (
          <article
            key={section.title}
            className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-lg font-semibold">{section.title}</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              {section.description}
            </p>
            <p className="mt-5 text-sm font-medium text-stone-500">
              Próximamente
            </p>
          </article>
        ))}
      </div>

      <OperatorAttendanceCharts />
    </section>
  )
}

export default OperatorDashboard