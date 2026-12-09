import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import i18n from '../../i18n/index.js'
import Textarea from '../../components/forms/Textarea.jsx'
import Pill from '../../components/ui/Pill.jsx'
import { completeRefund, getRefundByIdOrCode } from '../../lib/bookingApi.js'
import { extractApiError } from '../../lib/catalogApi.js'
import {
  formatCurrency,
  formatDateTimeReadable,
  refundStatusMeta,
} from '../../lib/formatters.js'
import { notify } from '../../lib/notify.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'

function OperatorRefundTicket() {
  const { t } = useTranslation()
  const { refundId } = useParams()
  const [refund, setRefund] = useState(null)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    getRefundByIdOrCode(refundId)
      .then((data) => {
        if (!cancelled) {
          setRefund(data)
          setNotes(data.notes ?? '')
          setErrorMessage('')
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setErrorMessage(extractApiError(error, i18n.t('refund.notFoundError')).message)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [refundId])

  async function handleComplete() {
    if (!refund) return
    setSubmitting(true)
    try {
      const updated = await completeRefund(refund.id, notes)
      setRefund(updated)
      notify.success(t('refund.done', { code: updated.refundCode }))
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <LoadingIndicator label={t('refund.loading')} />
  }

  if (!refund) {
    return (
      <div className="space-y-4 rounded-2xl border border-mist bg-surface p-8 text-center">
        <h1 className="text-2xl font-bold text-ink">{t('refund.notFound')}</h1>
        <p className="text-sm text-muted">{errorMessage}</p>
        <Link
          to="/operador/reservas"
          className="inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white"
        >
          {t('refund.back')}
        </Link>
      </div>
    )
  }

  const st = refundStatusMeta[refund.status] ?? { label: refund.status, tone: 'neutral' }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/operador/reservas" className="text-sm font-semibold text-brand hover:underline">
        {t('refund.backArrow')}
      </Link>

      <section className="space-y-5 rounded-2xl border border-mist bg-surface p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-bold text-brand">{refund.refundCode}</p>
            <h1 className="mt-1 text-2xl font-bold text-ink">{t('refund.title')}</h1>
          </div>
          <Pill tone={st.tone}>{st.label}</Pill>
        </div>

        <dl className="grid gap-4 rounded-xl border border-mist bg-canvas p-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase text-muted">{t('refund.reservation')}</dt>
            <dd className="mt-1 font-mono font-bold text-ink">{refund.reservationCode}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-muted">{t('refund.experience')}</dt>
            <dd className="mt-1 font-semibold text-ink">{refund.experienceTitle}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-muted">{t('refund.visitor')}</dt>
            <dd className="mt-1 text-ink">
              {refund.visitorName}
              {refund.visitorEmail ? ` (${refund.visitorEmail})` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-muted">{t('refund.amount')}</dt>
            <dd className="mt-1 text-lg font-extrabold text-brand">
              {formatCurrency(refund.amount, refund.currency)} ({refund.percentage} %)
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-muted">{t('refund.reason')}</dt>
            <dd className="mt-1 text-ink">{refund.reason}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-muted">{t('refund.requestedAt')}</dt>
            <dd className="mt-1 text-ink">{formatDateTimeReadable(refund.requestedAt)}</dd>
          </div>
          {refund.processedAt && (
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase text-muted">{t('refund.processedAt')}</dt>
              <dd className="mt-1 font-semibold text-emerald-700">
                {formatDateTimeReadable(refund.processedAt)}
              </dd>
            </div>
          )}
        </dl>

        {refund.status !== 'REALIZADO' && (
          <div className="space-y-3 border-t border-mist pt-4">
            <label htmlFor="refund-notes" className="block text-xs font-semibold text-muted">
              {t('refund.notes')}
            </label>
            <Textarea size="sm"
              id="refund-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('refund.notesPlaceholder')}
             
            />
            <button
              type="button"
              disabled={submitting}
              onClick={handleComplete}
              className="rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-50"
            >
              {submitting ? t('common.processing') : t('refund.markDone')}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

export default OperatorRefundTicket
