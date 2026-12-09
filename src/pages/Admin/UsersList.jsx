import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import EmptyState from '../../components/ui/EmptyState.jsx'
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx'
import Avatar from '../../components/ui/Avatar.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import Pagination from '../../components/ui/Pagination.jsx'
import Pill from '../../components/ui/Pill.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import LinkButton from '../../components/ui/LinkButton.jsx'
import api from '../../config/axios.js'
import { extractBackendErrorMessage } from '../../lib/operatorRequests.js'
import useAdminSearch from '../../lib/useAdminSearch.js'
import i18n, { currentLocale } from '../../i18n/index.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'

const ALL = 'todos'
const pageSize = 10

const roles = ['VISITANTE', 'OPERADOR', 'ADMIN']
// El estado se guarda con su nombre en español; statusKeys da la clave del texto traducido.
const statusKeys = { Activo: 'active', Suspendido: 'suspended', 'Sin verificar': 'unverified' }

const roleTones = { VISITANTE: 'neutral', OPERADOR: 'success', ADMIN: 'info' }
const statusTones = { Activo: 'success', Suspendido: 'danger', 'Sin verificar': 'pending' }

function statusLabel(dto) {
  if (dto.status === 'SUSPENDIDO' || dto.status === 'BLOQUEADO') return 'Suspendido'
  if (dto.status === 'PENDIENTE_VERIFICACION' || !dto.emailVerified) return 'Sin verificar'
  return 'Activo'
}

function toUser(dto) {
  return {
    id: dto.id,
    name: `${dto.firstName ?? ''} ${dto.lastName ?? ''}`.trim() || dto.email,
    email: dto.email,
    role: dto.role,
    status: statusLabel(dto),
    createdAt: dto.createdAt,
  }
}

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(currentLocale(), { day: '2-digit', month: 'short', year: 'numeric' })
    : '—'

function UsersList() {
  const { t } = useTranslation()
  const roleOptions = [
    { value: ALL, label: t('usersList.allRoles') },
    ...roles.map((value) => ({ value, label: t(`roles.${value}`) })),
  ]
  const statusOptions = [
    { value: ALL, label: t('usersList.allStatus') },
    ...Object.entries(statusKeys).map(([value, key]) => ({ value, label: t(`usersList.status.${key}`) })),
  ]
  const sortOptions = [
    { value: 'recientes', label: t('usersList.newest') },
    { value: 'antiguos', label: t('usersList.oldest') },
  ]
  const location = useLocation()
  const [query, setQuery] = useAdminSearch()
  const [role, setRole] = useState(ALL)
  const [status, setStatus] = useState(ALL)
  const [sort, setSort] = useState('recientes')
  const [page, setPage] = useState(1)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    api
      .get('/users')
      .then((response) => {
        if (!cancelled) setUsers((Array.isArray(response.data) ? response.data : []).map(toUser))
      })
      .catch((error) => {
        if (cancelled) return
        // El backend todavía puede no exponer el listado: no es un fallo, solo no está disponible.
        if (error?.response?.status === 404) setUnavailable(true)
        else setErrorMessage(extractBackendErrorMessage(error, i18n.t('usersList.loadError')))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const term = query.trim().toLowerCase()
  const matches = users
    .filter((user) => role === ALL || user.role === role)
    .filter((user) => status === ALL || user.status === status)
    .filter(
      (user) =>
        !term || user.name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term),
    )
  const ordered = sort === 'antiguos' ? [...matches].reverse() : matches
  const totalPages = Math.max(1, Math.ceil(ordered.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const visible = ordered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const filterBy = (setter) => (event) => {
    setter(event.target.value)
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('usersList.title')}
        subtitle={t('usersList.subtitle')}
        action={
          <LinkButton to="/admin/usuarios/nuevo" className="py-2 text-xs">
            {t('usersList.create')}
          </LinkButton>
        }
      />

      {location.state?.notice && (
        <FloatingNotice key={location.state.notice} tone="success">
          {location.state.notice}
        </FloatingNotice>
      )}
      {errorMessage && <FloatingNotice key={errorMessage}>{errorMessage}</FloatingNotice>}

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          label={t('usersList.search')}
          placeholder={t('usersList.searchPlaceholder')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPage(1)
          }}
          className="min-w-64 flex-1"
        />
        <FilterSelect label={t('usersList.role')} options={roleOptions} value={role} onChange={filterBy(setRole)} />
        <FilterSelect label={t('usersList.statusLabel')} options={statusOptions} value={status} onChange={filterBy(setStatus)} />
        <FilterSelect label={t('usersList.signup')} options={sortOptions} value={sort} onChange={filterBy(setSort)} />
      </div>

      {loading ? (
        <LoadingIndicator label={t('usersList.loading')} />
      ) : visible.length === 0 ? (
        <EmptyState
          size="compact"
          title={users.length === 0 ? t('usersList.none') : t('usersList.noMatch')}
          description={
            users.length > 0
              ? t('requestsQueue.tryFilters')
              : unavailable
                ? t('usersList.unavailable')
                : undefined
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-mist bg-surface">
            <div className="hidden grid-cols-[2fr_1fr_1fr_1fr] gap-4 border-b border-mist bg-canvas px-5 py-3 text-xs font-semibold text-muted md:grid">
              <span>{t('usersList.colUser')}</span>
              <span>{t('usersList.role')}</span>
              <span>{t('usersList.statusLabel')}</span>
              <span>{t('usersList.signup')}</span>
            </div>
            <ul className="divide-y divide-mist">
              {visible.map((user) => (
                <li
                  key={user.id}
                  className="grid items-center gap-3 px-5 py-4 md:grid-cols-[2fr_1fr_1fr_1fr] md:gap-4"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={user.name} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                  </div>
                  <div>
                    <Pill tone={roleTones[user.role]}>{t(`roles.${user.role}`, { defaultValue: user.role })}</Pill>
                  </div>
                  <div>
                    <Pill tone={statusTones[user.status]}>{t(`usersList.status.${statusKeys[user.status]}`)}</Pill>
                  </div>
                  <p className="text-sm text-ink">{formatDate(user.createdAt)}</p>
                </li>
              ))}
            </ul>
          </div>
          <Pagination
            summary={t('usersList.showing', {
              from: (currentPage - 1) * pageSize + 1,
              to: (currentPage - 1) * pageSize + visible.length,
              total: ordered.length,
            })}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  )
}

export default UsersList
