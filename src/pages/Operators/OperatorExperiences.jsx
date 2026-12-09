import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { buttonClass } from '../../components/ui/buttonStyles.js'
import usePanelSearch from '../../lib/usePanelSearch.js'
import Icon from '../../components/ui/Icon.jsx'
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
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'

const statusFilterValues = ['', 'PUBLICADA', 'BORRADOR', 'PAUSADA', 'RETIRADA']

function OperatorExperiences() {
  const { t } = useTranslation()
  const statusFilters = statusFilterValues.map((value) => ({
    value,
    label: t(value ? `operatorExperiences.filter${value}` : 'operatorExperiences.filterAll'),
  }))
  const [statusFilter, setStatusFilter] = useState('')
  const [searchTerm, setSearchTerm] = usePanelSearch()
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
          setErrorBanner(extractApiError(error, t('operatorDashboard.loadError')).message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchItems()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      notify.success(t('operatorExperiences.published', { title: exp.title }))
      await loadExperiences()
    } catch (error) {
      const parsed = extractApiError(error, t('operatorExperiences.publishError'))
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
      notify.success(t('operatorExperiences.paused', { title: exp.title }))
      await loadExperiences()
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setBusyId('')
    }
  }

  async function handleDelete(exp) {
    const confirmed = window.confirm(
      t('operatorExperiences.archiveConfirm', { title: exp.title }),
    )
    if (!confirmed) return
    setBusyId(exp.id)
    try {
      await deleteExperience(exp.id)
      notify.success(t('operatorExperiences.archived', { title: exp.title }))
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
          <p className="text-xs font-bold uppercase tracking-wide text-brand">{t('operatorNav.panelTitle')}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{t('operatorExperiences.title')}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {t('operatorExperiences.subtitle')}
          </p>
        </div>
        <Link
          to="/operador/experiencias/nueva"
          className={buttonClass('accent', 'shrink-0 gap-2 shadow-sm')}
        >
          <Icon name="plus" className="h-4 w-4" />
          {t('operatorExperiences.add')}
        </Link>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterSelect
          label={t('operatorExperiences.filterLabel')}
          options={statusFilters}
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="min-h-12 md:w-56"
        />

        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t('operatorExperiences.searchPlaceholder')}
          aria-label={t('operatorExperiences.searchLabel')}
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
          <p className="font-bold">{t('operatorExperiences.missing')}</p>
          <ul className="mt-2 list-disc pl-5 text-xs">
            {missingFieldsAlert.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </FloatingNotice>
      )}

      {loading ? (
        <LoadingIndicator label={t('operatorExperiences.loading')} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={t('operatorExperiences.emptyTitle')}
          description={t('operatorExperiences.emptyText')}
          action={{ to: '/operador/experiencias/nueva', label: t('operatorExperiences.create') }}
        />
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3" aria-label={t('operatorExperiences.title')}>
          {filtered.map((exp) => {
            const st = experienceStatusMeta[exp.status] ?? { label: exp.status, tone: 'neutral' }
            const cover = exp.images?.find((i) => i.isCover) || exp.images?.[0]
            const isBusy = busyId === exp.id
            const dimmed = exp.status === 'PAUSADA' || exp.status === 'RETIRADA'

            return (
              <article
                key={exp.id}
                className={`overflow-hidden rounded-2xl border border-mist bg-surface shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${dimmed ? 'opacity-80' : ''}`}
              >
                {cover?.url ? (
                  <img src={resolveMediaUrl(cover.url)} alt={exp.title} className="h-44 w-full object-cover" />
                ) : (
                  <div className="grid h-44 place-items-center bg-info-soft text-sm font-semibold text-brand" aria-hidden="true">
                    {t('operatorExperiences.noPhoto')}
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
                      {formatCurrency(exp.price, exp.currency)} <span className="font-normal text-muted">{t('operatorExperiences.perPerson')}</span>
                    </span>
                    <span className="text-muted">
                      {formatDuration(exp.durationMinutes)} · {t('operatorExperiences.photos', { count: exp.images?.length ?? 0 })}
                    </span>
                  </div>
                  {exp.withdrawalReason && (
                    <p role="note" className="mt-3 rounded-xl bg-danger-soft px-3 py-2 text-xs leading-5 text-danger">
                      <strong>{t('operatorExperiences.withdrawn')}</strong>{' '}
                      {t('operatorExperiences.reason', { reason: exp.withdrawalReason })}
                    </p>
                  )}

                  <Link
                    to={`/operador/experiencias/nueva?editar=${exp.id}`}
                    className="mt-5 flex min-h-11 items-center justify-center rounded-xl border border-mist text-sm font-semibold text-brand transition hover:border-brand hover:bg-info-soft"
                  >
                    {t('operatorExperiences.edit')}
                  </Link>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                    <Link
                      to={`/operador/cupos?experiencia=${exp.id}`}
                      className="rounded-xl px-2 py-2 text-sm font-semibold text-muted transition hover:bg-canvas hover:text-brand"
                    >
                      {t('operatorExperiences.slots')}
                    </Link>
                    {(exp.status === 'BORRADOR' || exp.status === 'PAUSADA') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePublish(exp)}
                        className="rounded-xl px-2 py-2 text-sm font-semibold text-brand transition hover:bg-info-soft disabled:opacity-50"
                      >
                        {t('operatorExperiences.publish')}
                      </button>
                    )}
                    {exp.status === 'PUBLICADA' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePause(exp)}
                        className="rounded-xl px-2 py-2 text-sm font-semibold text-muted transition hover:bg-canvas hover:text-amber-800 disabled:opacity-50"
                      >
                        {t('operatorExperiences.pause')}
                      </button>
                    )}
                    {exp.status !== 'RETIRADA' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(exp)}
                        className="rounded-xl px-2 py-2 text-sm font-semibold text-muted transition hover:bg-canvas hover:text-danger disabled:opacity-50"
                      >
                        {t('operatorExperiences.archive')}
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
