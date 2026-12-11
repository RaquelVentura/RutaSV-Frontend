import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import AdminCard from '../../components/admin/AdminCard.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Avatar from '../../components/ui/Avatar.jsx'
import Pill from '../../components/ui/Pill.jsx'
import LinkButton from '../../components/ui/LinkButton.jsx'
import { getMyExperiences } from '../../lib/catalogApi.js'
import {
  getOperatorRequests,
  OperatorRequestStatus,
} from '../../lib/operatorRequests.js'

// Todas las cifras salen de la API; mientras llegan (o si fallan) se muestran en cero.
function AdminDashboard() {
  const { t } = useTranslation()
  const [pendingRequests, setPendingRequests] = useState([])
  const [counts, setCounts] = useState({ pending: 0, operators: 0, experiences: 0 })
  const [activity, setActivity] = useState([])

  useEffect(() => {
    let active = true

    async function load() {
      const [pending, approved, experiences, recent] = await Promise.allSettled([
        getOperatorRequests({ pageNumber: 1, pageSize: 5, status: OperatorRequestStatus.PENDIENTE }),
        getOperatorRequests({ pageNumber: 1, pageSize: 1, status: OperatorRequestStatus.APROBADA }),
        getMyExperiences({ pageNumber: 1, pageSize: 1 }),
        getOperatorRequests({ pageNumber: 1, pageSize: 5 }),
      ])
      if (!active) return
      const value = (result) => (result.status === 'fulfilled' ? result.value : null)
      setPendingRequests(value(pending)?.data ?? [])
      setCounts({
        pending: value(pending)?.totalRecords ?? 0,
        operators: value(approved)?.totalRecords ?? 0,
        experiences: value(experiences)?.totalRecords ?? 0,
      })
      setActivity(value(recent)?.data ?? [])
    }

    load()

    return () => {
      active = false
    }
  }, [])

  const stats = [
    { label: t('adminDashboard.pending'), value: counts.pending, note: t('adminDashboard.pendingNote'), tone: 'pending' },
    { label: t('adminDashboard.companies'), value: counts.operators, note: t('adminDashboard.companiesNote'), tone: 'success' },
    { label: t('adminDashboard.experiences'), value: counts.experiences, note: t('adminDashboard.experiencesNote'), tone: 'info' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('admin.eyebrow')}
        align="start"
        title={t('adminDashboard.title')}
        subtitle={t('adminDashboard.subtitle')}
        action={
          <LinkButton to="/admin/solicitudes" variant="accent" className="shadow-sm">
            {t('adminDashboard.viewRequests')}
          </LinkButton>
        }
      />

      <section aria-label={t('adminDashboard.summary')} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <AdminCard key={stat.label}>
            <p className="text-sm text-muted">{stat.label}</p>
            <p className="mt-2 text-4xl font-extrabold tracking-tight text-ink">{stat.value}</p>
            <Pill tone={stat.tone} className="mt-3">
              {stat.note}
            </Pill>
          </AdminCard>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <AdminCard
          title={t('adminDashboard.pendingTitle')}
          action={
            <Link to="/admin/solicitudes" className="text-xs font-semibold text-brand">
              {t('adminDashboard.viewAll')}
            </Link>
          }
        >
          {pendingRequests.length === 0 ? (
            <p className="py-6 text-sm text-muted">
              {t('adminDashboard.noPending')}
            </p>
          ) : (
            <ul className="divide-y divide-mist">
              {pendingRequests.slice(0, 3).map((request) => (
                <li key={request.id} className="flex flex-wrap items-center gap-3 py-4">
                  <Avatar name={request.name} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{request.name}</p>
                    <p className="text-xs text-muted">
                      {request.business}
                      {request.address ? ` · ${request.address}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-xs text-muted">{request.sentAt}</span>
                    <Pill tone="pending">{t('status.request.PENDIENTE')}</Pill>
                  </div>
                  <LinkButton
                    to={`/admin/solicitudes/${request.id}`}
                    state={{ request }}
                    variant="outline"
                    className="px-3 py-1.5 text-xs"
                  >
                    {t('adminDashboard.review')}
                  </LinkButton>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard title={t('adminDashboard.recent')}>
          {activity.length === 0 ? (
            <p className="py-6 text-sm text-muted">{t('adminDashboard.noActivity')}</p>
          ) : (
            <ul className="divide-y divide-mist">
              {activity.map((item) => (
                <li key={item.id} className="py-3">
                  <p className="text-sm font-semibold text-ink">
                    {t(`adminDashboard.activity.${item.status}`, { defaultValue: t('adminDashboard.activity.default') })}
                  </p>
                  <p className="text-xs text-muted">
                    {item.name} · {item.sentAt}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>
    </div>
  )
}

export default AdminDashboard
