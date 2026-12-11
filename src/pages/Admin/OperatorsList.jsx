import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Avatar from '../../components/ui/Avatar.jsx'
import Pagination from '../../components/ui/Pagination.jsx'
import Pill from '../../components/ui/Pill.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import { extractBackendErrorMessage, getOperatorRequests, OperatorRequestStatus } from '../../lib/operatorRequests.js'
import usePanelSearch from '../../lib/usePanelSearch.js'
import i18n, { currentLocale } from '../../i18n/index.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'

const actionClass =
  'rounded-lg border px-3 py-1 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40'
const neutralAction = `${actionClass} border-brand text-brand hover:bg-info-soft`

// Los operadores son los negocios con solicitud aprobada.
function OperatorsList() {
  const { t } = useTranslation()
  const location = useLocation()
  const [query, setQuery] = usePanelSearch()
  const [operators, setOperators] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    getOperatorRequests({ pageNumber: 1, pageSize: 100, status: OperatorRequestStatus.APROBADA })
      .then((response) => {
        if (!cancelled) setOperators(response.data)
      })
      .catch((error) => {
        if (!cancelled) setErrorMessage(extractBackendErrorMessage(error, i18n.t('operatorsList.loadError')))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const term = query.trim().toLowerCase()
  const visible = useMemo(
    () =>
      operators.filter(
        (operator) =>
          !term ||
          operator.tradeName.toLowerCase().includes(term) ||
          operator.contactEmail.toLowerCase().includes(term),
      ),
    [operators, term],
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('admin.eyebrow')}
        align="start"
        title={t('operatorsList.title')}
        subtitle={t('operatorsList.subtitle')}
      />

      {location.state?.notice && (
        <FloatingNotice key={location.state.notice} tone="success">
          {location.state.notice}
        </FloatingNotice>
      )}
      {errorMessage && <FloatingNotice key={errorMessage}>{errorMessage}</FloatingNotice>}

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          label={t('operatorsList.search')}
          placeholder={t('operatorsList.searchPlaceholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-64 flex-1"
        />
      </div>

      {loading ? (
        <LoadingIndicator label={t('operatorsList.loading')} />
      ) : visible.length === 0 ? (
        <EmptyState
          size="compact"
          title={operators.length === 0 ? t('operatorsList.none') : t('operatorsList.noMatch')}
          description={
            operators.length === 0
              ? t('operatorsList.noneHint')
              : t('requestsQueue.tryFilters')
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-mist bg-surface">
            <div className="hidden grid-cols-[2fr_1fr_1fr_2fr] gap-4 border-b border-mist bg-canvas px-5 py-3 text-xs font-semibold text-muted md:grid">
              <span>{t('operatorsList.colOperator')}</span>
              <span>{t('operatorsList.colStatus')}</span>
              <span>{t('operatorsList.colApproved')}</span>
              <span>{t('operatorsList.colActions')}</span>
            </div>
            <ul className="divide-y divide-mist">
              {visible.map((operator) => (
                <li
                  key={operator.id}
                  className="grid items-center gap-3 px-5 py-4 md:grid-cols-[2fr_1fr_1fr_2fr] md:gap-4"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={operator.tradeName} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{operator.tradeName}</p>
                      <p className="truncate text-xs text-muted">{operator.contactEmail}</p>
                    </div>
                  </div>
                  <div>
                    <Pill tone="success">{t('operatorsList.active')}</Pill>
                  </div>
                  <p className="text-sm text-ink">{operator.reviewedAt ? new Date(operator.reviewedAt).toLocaleDateString(currentLocale(), { day: '2-digit', month: 'short', year: 'numeric' }) : operator.sentShort}</p>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/empresas/${operator.companyId}`}
                      aria-label={t('operatorsList.profileOf', { name: operator.tradeName })}
                      className={neutralAction}
                    >
                      {t('operatorsList.profile')}
                    </Link>
                    <Link
                      to={`/admin/experiencias?q=${encodeURIComponent(operator.tradeName)}`}
                      aria-label={t('operatorsList.experiencesOf', { name: operator.tradeName })}
                      className={neutralAction}
                    >
                      {t('operatorsList.experiences')}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <Pagination
            summary={t('operatorsList.showing', { shown: visible.length, total: operators.length })}
            pages={[1]}
          />
        </>
      )}
    </div>
  )
}

export default OperatorsList
