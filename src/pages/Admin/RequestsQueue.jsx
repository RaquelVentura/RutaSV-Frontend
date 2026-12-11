import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Avatar from '../../components/ui/Avatar.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import Pagination from '../../components/ui/Pagination.jsx'
import Pill from '../../components/ui/Pill.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import LinkButton from '../../components/ui/LinkButton.jsx'
import {
  extractBackendErrorMessage,
  getOperatorRequests,
  OperatorRequestStatus,
  StatusMeta,
} from '../../lib/operatorRequests.js'
import usePanelSearch from '../../lib/usePanelSearch.js'
import i18n from '../../i18n/index.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'

const allStatuses = 'todos'
const defaultPageSize = 10

const statusValues = [
  OperatorRequestStatus.PENDIENTE,
  OperatorRequestStatus.APROBADA,
  OperatorRequestStatus.RECHAZADA,
  OperatorRequestStatus.CANCELADA,
]

function EmptyQueue({ filtered }) {
  const { t } = useTranslation()
  return (
    <EmptyState
      size="compact"
      icon={
        <p aria-hidden="true" className="text-2xl text-success">
          ✓
        </p>
      }
      title={filtered ? t('requestsQueue.noMatch') : t('requestsQueue.empty')}
      description={
        filtered ? t('requestsQueue.tryFilters') : t('requestsQueue.emptyHint')
      }
    />
  )
}

function RequestsQueue() {
  const { t } = useTranslation()
  const statusOptions = [
    ...statusValues.map((value) => ({ value, label: t(`requestsQueue.${value}`) })),
    { value: allStatuses, label: t('requestsQueue.all') },
  ]
  const sortOptions = [
    { value: 'recientes', label: t('requestsQueue.newest') },
    { value: 'antiguas', label: t('requestsQueue.oldest') },
  ]
  const [query, setQuery] = usePanelSearch()
  const [status, setStatus] = useState(OperatorRequestStatus.PENDIENTE)
  const [sort, setSort] = useState('recientes')
  const [pageNumber, setPageNumber] = useState(1)
  const [pagedData, setPagedData] = useState({
    data: [],
    totalRecords: 0,
    totalPages: 1,
    currentPage: 1,
    pageSize: defaultPageSize,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadRequests() {
      setLoading(true)
      setError('')
      try {
        const response = await getOperatorRequests({
          pageNumber,
          pageSize: defaultPageSize,
          status: status === allStatuses ? undefined : status,
        })
        if (active) {
          setPagedData(response)
        }
      } catch (err) {
        if (active) {
          setError(
            extractBackendErrorMessage(err, i18n.t('requestsQueue.loadError')),
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadRequests()

    return () => {
      active = false
    }
  }, [pageNumber, status])

  const term = query.trim().toLowerCase()
  const requests = pagedData.data
    .filter(
      (request) =>
        !term ||
        [
          request.name,
          request.email,
          request.business,
          request.legalName,
          request.address,
          request.message,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term)),
    )
    .sort((a, b) => (sort === 'recientes' ? b.order - a.order : a.order - b.order))

  const filtered = term !== '' || status !== OperatorRequestStatus.PENDIENTE

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('admin.eyebrow')}
        align="start"
        title={t('requestsQueue.title')}
        subtitle={t('requestsQueue.subtitle')}
      />

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          label={t('requestsQueue.search')}
          placeholder={t('requestsQueue.searchPlaceholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-64 flex-1"
        />
        <FilterSelect
          label={t('requestsQueue.status')}
          options={statusOptions}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPageNumber(1)
          }}
        />
        <FilterSelect
          label={t('requestsQueue.age')}
          options={sortOptions}
          value={sort}
          onChange={(event) => setSort(event.target.value)}
        />
      </div>

      {error && (
        <FloatingNotice key={error} tone="warning">
          {error}
        </FloatingNotice>
      )}

      {loading ? (
        <LoadingIndicator label={t('requestsQueue.loading')} />
      ) : requests.length === 0 ? (
        <EmptyQueue filtered={filtered} />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-mist bg-surface">
            <div className="hidden grid-cols-[1.4fr_1.4fr_1.2fr_1fr_1fr_auto] gap-4 border-b border-mist bg-canvas px-5 py-3 text-xs font-semibold text-muted md:grid">
              <span>{t('requestsQueue.colApplicant')}</span>
              <span>{t('requestsQueue.colBusiness')}</span>
              <span>{t('requestsQueue.colContact')}</span>
              <span>{t('requestsQueue.colSent')}</span>
              <span>{t('requestsQueue.status')}</span>
              <span className="w-20" />
            </div>
            <ul className="divide-y divide-mist">
              {requests.map((request) => {
                const pill = StatusMeta[request.status] ?? StatusMeta.PENDIENTE
                return (
                  <li
                    key={request.id}
                    className="grid items-center gap-3 px-5 py-4 md:grid-cols-[1.4fr_1.4fr_1.2fr_1fr_1fr_auto] md:gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={request.name} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">{request.name}</p>
                        <p className="truncate text-xs text-muted">{request.email}</p>
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{request.business}</p>
                      {request.legalName && (
                        <p className="truncate text-xs text-muted">{request.legalName}</p>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{request.phone}</p>
                      <p className="truncate text-xs text-muted">{request.address}</p>
                    </div>
                    <p className="text-sm text-ink">{request.sentAt}</p>
                    <div>
                      <Pill tone={pill.tone}>{pill.label}</Pill>
                    </div>
                    <LinkButton
                      to={`/admin/solicitudes/${request.id}`}
                      state={{ request }}
                      variant="outline"
                      className="w-20 px-3 py-1.5 text-xs"
                    >
                      {t('requestsQueue.review')}
                    </LinkButton>
                  </li>
                )
              })}
            </ul>
          </div>
          <Pagination
            currentPage={pagedData.currentPage}
            totalPages={pagedData.totalPages}
            onPageChange={setPageNumber}
            summary={t('requestsQueue.showing', { shown: requests.length, total: pagedData.totalRecords })}
          />
        </>
      )}
    </div>
  )
}

export default RequestsQueue
