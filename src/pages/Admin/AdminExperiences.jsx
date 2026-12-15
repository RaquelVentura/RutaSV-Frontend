// Panel del admin: todas las experiencias del catálogo, con búsqueda y filtro de estado.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import Pill from '../../components/ui/Pill.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import { extractApiError, getMyExperiences } from '../../lib/catalogApi.js'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'
import { experienceStatusMeta, formatCurrency } from '../../lib/formatters.js'
import usePanelSearch from '../../lib/usePanelSearch.js'
import i18n from '../../i18n/index.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'
import useApiData from '../../lib/useApiData.js'

const statusValues = ['PUBLICADA', 'BORRADOR', 'PAUSADA', 'RETIRADA']
const pageSize = 100
const maxPages = 20

// Trae todas las páginas: con una sola, las experiencias después de la 100 no aparecían.
async function loadAllExperiences(filters) {
  const all = []
  for (let pageNumber = 1; pageNumber <= maxPages; pageNumber += 1) {
    const response = await getMyExperiences({ ...filters, pageNumber, pageSize })
    const items = response?.data ?? []
    all.push(...items)
    const totalPages = response?.totalPages ?? 1
    if (items.length < pageSize || pageNumber >= totalPages) break
  }
  return all
}

function AdminExperiences() {
  const { t } = useTranslation()
  const statusOptions = [
    { value: '', label: t('adminExperiences.all') },
    ...statusValues.map((value) => ({ value, label: t(`adminExperiences.${value}`) })),
  ]
  const [query, setQuery] = usePanelSearch()
  const [statusFilter, setStatusFilter] = useState('')

  // ?empresa=<id> llega desde «Ver experiencias» de un operador: el backend filtra por empresa.
  const [searchParams, setSearchParams] = useSearchParams()
  const companyId = searchParams.get('empresa') ?? ''

  const { data: experiences, error, loading } = useApiData(
    () => loadAllExperiences({ status: statusFilter || undefined, companyId: companyId || undefined }),
    [statusFilter, companyId],
    { initialData: [] },
  )
  const companyName = companyId ? experiences.find((item) => item.companyId === companyId)?.companyTradeName : ''

  function clearCompany() {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        next.delete('empresa')
        return next
      },
      { replace: true },
    )
  }
  const errorBanner = error ? extractApiError(error, i18n.t('adminExperiences.loadError')).message : ''

  const visible = useMemo(() => {
    const term = query.trim().toLocaleLowerCase()
    if (!term) return experiences
    return experiences.filter((item) =>
      `${item.title} ${item.companyTradeName ?? ''} ${item.municipalityName} ${item.departmentName}`.toLocaleLowerCase().includes(term),
    )
  }, [experiences, query])

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={t('admin.eyebrow')}
        align="start"
        title={t('adminExperiences.title')}
        subtitle={t('adminExperiences.subtitle')}
      />

      <section className="grid gap-3 md:grid-cols-[minmax(240px,1fr)_auto] md:items-center">
        <SearchInput
          label={t('adminExperiences.search')}
          placeholder={t('adminExperiences.searchPlaceholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <FilterSelect
          label={t('adminExperiences.filter')}
          options={statusOptions}
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="min-h-12 md:w-56"
        />
      </section>

      {companyId && (
        <p className="-mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
          {t('adminExperiences.companyFilter')}
          <button
            type="button"
            onClick={clearCompany}
            aria-label={t('adminExperiences.clearCompany')}
            className="inline-flex items-center gap-1.5 rounded-full bg-info-soft px-3 py-1 text-xs font-semibold text-brand hover:bg-mist"
          >
            {companyName || t('adminExperiences.selectedCompany')} <span aria-hidden="true">×</span>
          </button>
        </p>
      )}

      {errorBanner && (
        <FloatingNotice key={errorBanner} tone="error">
          {errorBanner}
        </FloatingNotice>
      )}

      {loading ? (
        <LoadingIndicator label={t('adminExperiences.loading')} />
      ) : visible.length === 0 ? (
        <EmptyState size="compact" title={t('adminExperiences.empty')} description={t('adminExperiences.emptyHint')} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label={t('adminExperiences.title')}>
          {visible.map((item) => {
            const status = experienceStatusMeta[item.status] ?? { label: item.status, tone: 'neutral' }
            const cover = item.images?.find((image) => image.isCover) || item.images?.[0]
            return (
              <li key={item.id}>
                <Link
                  to={`/admin/experiencias/${item.id}`}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-mist bg-surface transition hover:border-brand hover:shadow-md"
                >
                  <span className="relative block aspect-[4/3] overflow-hidden bg-info-soft">
                    {cover?.url ? (
                      <img
                        src={resolveMediaUrl(cover.url)}
                        alt=""
                        loading="lazy"
                        className={`h-full w-full object-cover transition group-hover:scale-[1.03] ${item.status === 'RETIRADA' ? 'grayscale' : ''}`}
                      />
                    ) : (
                      <span className="grid h-full w-full place-items-center px-3 text-center text-xs font-semibold text-muted">
                        {t('adminExperiences.noPhoto')}
                      </span>
                    )}
                    <Pill tone={status.tone} className="absolute left-3 top-3 shadow-sm">
                      {status.label}
                    </Pill>
                  </span>
                  <span className="flex flex-1 flex-col gap-1 p-4">
                    <span className="text-sm font-bold leading-5 text-ink">{item.title}</span>
                    {item.companyTradeName && (
                      <span className="text-xs font-semibold text-brand">{item.companyTradeName}</span>
                    )}
                    <span className="text-xs text-muted">
                      {item.municipalityName}, {item.departmentName}
                    </span>
                    <span className="mt-auto flex items-center justify-between pt-3 text-xs">
                      <span className="font-semibold text-ink">
                        {t('adminExperiences.perPerson', { price: formatCurrency(item.price, item.currency) })}
                      </span>
                      <span className="text-muted">{t('adminExperiences.photos', { count: item.images?.length ?? 0 })}</span>
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default AdminExperiences
