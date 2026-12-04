import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import Pill from '../../components/ui/Pill.jsx'
import {
  deleteExperience,
  extractApiError,
  getMyExperiences,
  pauseExperience,
  publishExperience,
} from '../../lib/catalogApi.js'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'
import {
  experienceStatusMeta,
  formatCurrency,
  formatDuration,
} from '../../lib/formatters.js'
import { notify } from '../../lib/notify.js'

const statusFilters = [
  { value: '', label: 'Estado: todas' },
  { value: 'PUBLICADA', label: 'Publicadas' },
  { value: 'BORRADOR', label: 'Borradores' },
  { value: 'PAUSADA', label: 'Pausadas' },
  { value: 'RETIRADA', label: 'Retiradas' },
]

function OperatorExperiences() {
  const [statusFilter, setStatusFilter] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [experiences, setExperiences] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorBanner, setErrorBanner] = useState('')
  const [missingFieldsAlert, setMissingFieldsAlert] = useState([])
  const [busyId, setBusyId] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  function loadExperiences() {
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    let cancelled = false
    async function fetchItems() {
      try {
        const response = await getMyExperiences({
          pageNumber: 1,
          pageSize: 100,
          status: statusFilter || undefined,
        })
        if (!cancelled) {
          setErrorBanner('')
          setExperiences(response?.data ?? [])
        }
      } catch (error) {
        if (!cancelled) {
          setErrorBanner(extractApiError(error, 'No se pudieron cargar tus experiencias.').message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchItems()
    return () => {
      cancelled = true
    }
  }, [statusFilter, reloadKey])

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return experiences
    return experiences.filter(
      (exp) =>
        exp.title.toLowerCase().includes(q) ||
        (exp.municipalityName ?? '').toLowerCase().includes(q) ||
        (exp.departmentName ?? '').toLowerCase().includes(q),
    )
  }, [experiences, searchTerm])

  async function handlePublish(exp) {
    setBusyId(exp.id)
    setMissingFieldsAlert([])
    try {
      await publishExperience(exp.id)
      notify.success(`"${exp.title}" fue publicada en el catálogo.`)
      await loadExperiences()
    } catch (error) {
      const parsed = extractApiError(error, 'No se pudo publicar la experiencia.')
      if (parsed.missingFields.length > 0) {
        setMissingFieldsAlert(parsed.missingFields)
      }
      notify.error(parsed.message)
    } finally {
      setBusyId('')
    }
  }

  async function handlePause(exp) {
    setBusyId(exp.id)
    try {
      await pauseExperience(exp.id)
      notify.success(`"${exp.title}" fue pausada.`)
      await loadExperiences()
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setBusyId('')
    }
  }

  async function handleDelete(exp) {
    const confirmed = window.confirm(
      `¿Archivar (borrado lógico) "${exp.title}"? Si tiene reservas futuras activas, pasarán a PENDIENTE_DECISION (RN-21) y se notificará a los visitantes.`,
    )
    if (!confirmed) return
    setBusyId(exp.id)
    try {
      await deleteExperience(exp.id)
      notify.success(`"${exp.title}" fue archivada correctamente.`)
      await loadExperiences()
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">Mis experiencias</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Administra las actividades que ofreces a los viajeros.
          </p>
        </div>
        <Link
          to="/operador/experiencias/nueva"
          aria-label="Agregar experiencia"
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-black/10 bg-brand text-2xl font-medium text-white transition hover:bg-brand-dark"
        >
          +
        </Link>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterSelect
          label="Filtrar por estado"
          options={statusFilters}
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="min-h-12 md:w-56"
        />

        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar por título o municipio..."
          aria-label="Buscar mis experiencias"
          className="w-full rounded-xl border border-mist bg-surface px-3.5 py-2 text-sm text-ink sm:w-64"
        />
      </div>

      {errorBanner && (
        <FloatingNotice key={errorBanner} tone="error">
          {errorBanner}
        </FloatingNotice>
      )}

      {missingFieldsAlert.length > 0 && (
        <FloatingNotice key={missingFieldsAlert.join('|')} tone="warning">
          <p className="font-bold">Faltan requisitos para publicar esta experiencia (RN-23):</p>
          <ul className="mt-2 list-disc pl-5 text-xs">
            {missingFieldsAlert.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </FloatingNotice>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl border border-mist bg-surface" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No hay experiencias registradas"
          description="Crea tu primera experiencia con fotos, ubicación en mapa y cupos."
          action={{ to: '/operador/experiencias/nueva', label: 'Crear experiencia' }}
        />
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3" aria-label="Mis experiencias">
          {filtered.map((exp) => {
            const st = experienceStatusMeta[exp.status] ?? { label: exp.status, tone: 'neutral' }
            const cover = exp.images?.find((i) => i.isCover) || exp.images?.[0]
            const isBusy = busyId === exp.id
            const dimmed = exp.status === 'PAUSADA' || exp.status === 'RETIRADA'

            return (
              <article
                key={exp.id}
                className={`overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${dimmed ? 'opacity-80' : ''}`}
              >
                {cover?.url ? (
                  <img src={resolveMediaUrl(cover.url)} alt={exp.title} className="h-44 w-full object-cover" />
                ) : (
                  <div className="grid h-44 place-items-center bg-info-soft text-sm font-semibold text-brand" aria-hidden="true">
                    Sin foto
                  </div>
                )}
                <div className="p-5 lg:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="text-lg font-bold leading-6 text-ink">{exp.title}</h2>
                    <Pill tone={st.tone}>{st.label}</Pill>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {exp.municipalityName}, {exp.departmentName}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink">
                      {formatCurrency(exp.price, exp.currency)} <span className="font-normal text-muted">/ persona</span>
                    </span>
                    <span className="text-muted">
                      {formatDuration(exp.durationMinutes)} · {exp.images?.length ?? 0} foto(s)
                    </span>
                  </div>
                  {exp.withdrawalReason && (
                    <p role="note" className="mt-3 rounded-xl bg-danger-soft px-3 py-2 text-xs leading-5 text-danger">
                      <strong>Retirada por el administrador.</strong> Motivo: {exp.withdrawalReason}
                    </p>
                  )}

                  <Link
                    to={`/operador/experiencias/nueva?editar=${exp.id}`}
                    className="mt-5 flex min-h-11 items-center justify-center rounded-xl border border-black/15 text-sm font-semibold text-brand transition hover:border-brand hover:bg-info-soft"
                  >
                    Editar experiencia
                  </Link>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                    <Link
                      to={`/operador/cupos?experiencia=${exp.id}`}
                      className="rounded-xl px-2 py-2 text-sm font-semibold text-muted transition hover:bg-canvas hover:text-brand"
                    >
                      Cupos
                    </Link>
                    {(exp.status === 'BORRADOR' || exp.status === 'PAUSADA') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePublish(exp)}
                        className="rounded-xl px-2 py-2 text-sm font-semibold text-brand transition hover:bg-info-soft disabled:opacity-50"
                      >
                        Publicar
                      </button>
                    )}
                    {exp.status === 'PUBLICADA' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePause(exp)}
                        className="rounded-xl px-2 py-2 text-sm font-semibold text-muted transition hover:bg-canvas hover:text-amber-800 disabled:opacity-50"
                      >
                        Pausar
                      </button>
                    )}
                    {exp.status !== 'RETIRADA' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(exp)}
                        className="rounded-xl px-2 py-2 text-sm font-semibold text-muted transition hover:bg-canvas hover:text-danger disabled:opacity-50"
                      >
                        Archivar
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}

export default OperatorExperiences
