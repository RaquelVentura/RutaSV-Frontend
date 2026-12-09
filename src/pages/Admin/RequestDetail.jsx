import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import RequestDocumentCard from '../../components/operator/RequestDocumentCard.jsx'
import DetailItem from '../../components/ui/DetailItem.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import AdminCard from '../../components/admin/AdminCard.jsx'
import Dialog from '../../components/ui/Dialog.jsx'
import Pill from '../../components/ui/Pill.jsx'
import Button from '../../components/ui/Button.jsx'
import LinkButton from '../../components/ui/LinkButton.jsx'
import {
  extractBackendErrorMessage,
  formatShortDate,
  getOperatorRequests,
  normalizeOperatorRequest,
  OperatorRequestStatus,
  reviewOperatorRequest,
  StatusMeta,
} from '../../lib/operatorRequests.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'

// Tras rechazar, el aviso se queda visible este tiempo y luego se vuelve a la lista de solicitudes.
const redirectAfterRejectMs = 5000

function RequestDetail() {
  const { t } = useTranslation()
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const initialFromState =
    location.state?.request && String(location.state.request.id) === String(id)
      ? normalizeOperatorRequest(location.state.request)
      : null

  const [request, setRequest] = useState(initialFromState)
  const [loading, setLoading] = useState(!initialFromState)
  const [reason, setReason] = useState(initialFromState?.rejectionReason || '')
  const [reasonError, setReasonError] = useState('')
  const [actionError, setActionError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [dialog, setDialog] = useState(null)
  const [justReviewed, setJustReviewed] = useState(null)
  const [previewDoc, setPreviewDoc] = useState(null)

  useEffect(() => {
    if (justReviewed !== 'RECHAZADA') return undefined
    const timer = setTimeout(() => navigate('/admin/solicitudes'), redirectAfterRejectMs)
    return () => clearTimeout(timer)
  }, [justReviewed, navigate])

  useEffect(() => {
    let active = true

    async function fetchDetail() {
      if (!initialFromState) {
        setLoading(true)
      }
      try {
        const paged = await getOperatorRequests({ pageNumber: 1, pageSize: 100 })
        if (!active) return
        const match = paged.data.find((item) => String(item.id) === String(id))
        if (match) {
          setRequest(match)
          if (match.rejectionReason) {
            setReason(match.rejectionReason)
          }
        } else if (!initialFromState) {
          setRequest(null)
        }
      } catch {
        if (active && !initialFromState) {
          setRequest(null)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchDetail()

    return () => {
      active = false
    }
  }, [id, initialFromState])

  if (loading) {
    return (
      <LoadingIndicator label={t('requestDetail.loading')} />
    )
  }

  if (!request) {
    return (
      <section>
        <h1 className="text-3xl font-extrabold text-ink">{t('requestDetail.notFound')}</h1>
        <p className="mt-2 text-muted">{t('requestDetail.notFoundText')}</p>
        <LinkButton to="/admin/solicitudes" className="mt-6">
          {t('requestDetail.backList')}
        </LinkButton>
      </section>
    )
  }

  const status = request.status || OperatorRequestStatus.PENDIENTE
  const resolved = status !== OperatorRequestStatus.PENDIENTE
  const pill = StatusMeta[status] ?? StatusMeta.PENDIENTE
  const documents = Array.isArray(request.documents) ? request.documents : []

  function openReject() {
    const trimmed = reason.trim()
    if (!trimmed) {
      setReasonError(t('requestDetail.reasonRequired'))
      return
    }
    if (trimmed.length > 500) {
      setReasonError(t('requestDetail.reasonLong'))
      return
    }
    setReasonError('')
    setActionError('')
    setDialog('reject')
  }

  async function confirmApprove() {
    setIsSubmitting(true)
    setActionError('')
    try {
      const updated = await reviewOperatorRequest(request.id, {
        isApproved: true,
        rejectionReason: null,
      })
      setRequest(updated)
      setJustReviewed('APROBADA')
      setDialog(null)
    } catch (error) {
      setActionError(
        extractBackendErrorMessage(error, t('requestDetail.approveError')),
      )
      setDialog(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function confirmReject() {
    const trimmed = reason.trim()
    if (!trimmed) {
      setReasonError(t('requestDetail.reasonRequired'))
      return
    }
    if (trimmed.length > 500) {
      setReasonError(t('requestDetail.reasonLong'))
      return
    }

    setIsSubmitting(true)
    setActionError('')
    try {
      const updated = await reviewOperatorRequest(request.id, {
        isApproved: false,
        rejectionReason: trimmed,
      })
      setRequest(updated)
      setJustReviewed('RECHAZADA')
      setDialog(null)
    } catch (error) {
      setActionError(
        extractBackendErrorMessage(error, t('requestDetail.rejectError')),
      )
      setDialog(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <Link to="/admin/solicitudes" className="text-xs font-semibold text-brand">
        {t('requestDetail.back')}
      </Link>

      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold text-ink">{t('requestDetail.title', { name: request.name })}</h1>
          <Pill tone={pill.tone}>{pill.label}</Pill>
        </div>
        <p className="mt-2 text-sm text-muted">
          {t('myRequest.sent', { date: request.sentLong })}
          {!resolved && t('requestDetail.mustResolve')}
        </p>
      </header>

      {actionError && (
        <FloatingNotice key={actionError} tone="warning">
          {actionError}
        </FloatingNotice>
      )}

      {/* Solo al resolver: al volver a abrirla, el estado se ve en la etiqueta y el historial. */}
      {justReviewed === 'APROBADA' && (
        <FloatingNotice key="aprobada" tone="success" duration={7000}>
          {t('requestDetail.approvedNotice', {
            name: request.name,
            role: request.userRole || 'OPERADOR',
          })}
        </FloatingNotice>
      )}
      {justReviewed === 'RECHAZADA' && (
        <FloatingNotice key="rechazada" tone="success" duration={redirectAfterRejectMs}>
          <p className="font-semibold">{t('requestDetail.rejectedNotice')}</p>
          <p className="mt-1 text-xs">{t('requestDetail.redirecting')}</p>
        </FloatingNotice>
      )}

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <AdminCard title={t('requestDetail.applicant')}>
            <dl className="grid gap-4 sm:grid-cols-2">
              <DetailItem label={t('requestDetail.name')}>{request.name}</DetailItem>
              <DetailItem label={t('requestDetail.email')}>{request.email}</DetailItem>
              <DetailItem label={t('requestDetail.phone')}>{request.userPhone}</DetailItem>
              <DetailItem label={t('requestDetail.userRole')}>{request.userRole}</DetailItem>
              <div>
                <dt className="text-xs text-muted">{t('requestDetail.accountStatus')}</dt>
                <dd className="mt-1">
                  <Pill tone="success">{request.userStatus}</Pill>
                </dd>
              </div>
            </dl>
          </AdminCard>

          <AdminCard title={t('myRequest.business')}>
            <dl className="grid gap-4 sm:grid-cols-2">
              <DetailItem label={t('myRequest.tradeName')}>{request.tradeName}</DetailItem>
              <DetailItem label={t('myRequest.legalName')}>{request.legalName || t('myRequest.notSpecified')}</DetailItem>
              <DetailItem label={t('myRequest.contactEmail')}>{request.contactEmail}</DetailItem>
              <DetailItem label={t('requestDetail.phone')}>{request.phone}</DetailItem>
              {request.whatsapp && <DetailItem label="WhatsApp">{request.whatsapp}</DetailItem>}
              {request.municipalityId && (
                <DetailItem label={t('myRequest.municipalityId')}>{request.municipalityId}</DetailItem>
              )}
              <DetailItem label={t('myRequest.address')}>{request.address}</DetailItem>
              <DetailItem label={t('myRequest.companyStatus')}>{request.companyStatus}</DetailItem>
            </dl>
            <p className="mt-4 text-xs text-muted">{t('requestDetail.descriptionLabel')}</p>
            <p className="mt-0.5 text-sm text-ink">{request.description}</p>
            {request.message && (
              <>
                <p className="mt-4 text-xs text-muted">{t('requestDetail.applicantMessage')}</p>
                <p className="mt-0.5 text-sm text-ink">{request.message}</p>
              </>
            )}
          </AdminCard>

          <AdminCard title={t('requestDetail.docsTitle')}>
            <p className="rounded-lg bg-info-soft px-3 py-2 text-xs text-brand">
              {t('requestDetail.privateFiles')}
            </p>
            <div className="mt-4 flex items-center gap-2">
              <h3 className="text-sm font-bold text-ink">{t('requestDetail.supportDocs')}</h3>
              <Pill tone="info">{t('myRequest.docCount', { count: documents.length })}</Pill>
            </div>
            {documents.length === 0 ? (
              <p className="mt-3 text-xs text-muted">{t('requestDetail.noDocs')}</p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {documents.map((doc) => (
                  <RequestDocumentCard
                    key={doc.id || `${doc.type}-${doc.objectKey || doc.url}`}
                    document={doc}
                    onPreview={setPreviewDoc}
                  />
                ))}
              </div>
            )}
            {request.website && (
              <>
                <p className="mt-4 text-xs text-muted">{t('myRequest.website')}</p>
                <a
                  href={request.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold text-brand"
                >
                  {request.website}
                </a>
              </>
            )}
          </AdminCard>
        </div>

        <div className="space-y-4">
          <AdminCard title={t('requestDetail.decision')}>
            <p className="text-xs text-muted">
              {t('requestDetail.decisionHelp')}
            </p>
            <Button
              variant="success"
              className="mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50"
              disabled={resolved || isSubmitting}
              onClick={() => {
                setActionError('')
                setDialog('approve')
              }}
            >
              {t('requestDetail.approve')}
            </Button>

            <div className="mt-5 border-t border-mist pt-4">
              <div className="flex items-center gap-2">
                <label htmlFor="reject-reason" className="text-sm font-bold text-ink">
                  {t('requestDetail.reason')}
                </label>
                <Pill tone="danger">{t('requestDetail.required')}</Pill>
              </div>
              <textarea
                id="reject-reason"
                rows="3"
                value={reason}
                disabled={resolved || isSubmitting}
                aria-invalid={Boolean(reasonError)}
                aria-describedby={reasonError ? 'reject-reason-error' : undefined}
                onChange={(event) => {
                  setReason(event.target.value)
                  setReasonError('')
                }}
                placeholder={t('requestDetail.reasonPlaceholder')}
                className="mt-2 w-full rounded-xl border border-mist bg-canvas px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 aria-invalid:border-danger"
              />
              {reasonError && (
                <p id="reject-reason-error" role="alert" className="mt-1 text-xs text-danger">
                  {reasonError}
                </p>
              )}
              <button
                type="button"
                disabled={resolved || isSubmitting}
                onClick={openReject}
                className="mt-3 w-full rounded-xl border border-danger px-5 py-2.5 text-sm font-semibold text-danger transition-colors hover:bg-danger-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 disabled:opacity-50"
              >
                {t('requestDetail.reject')}
              </button>
            </div>
          </AdminCard>

          <AdminCard title={t('requestDetail.history')}>
            <ul className="space-y-1 text-xs text-muted">
              <li>• {request.sentShort} · {t('requestDetail.sent')}</li>
              {status === OperatorRequestStatus.PENDIENTE && (
                <li>• {request.sentShort} · {t('requestDetail.pendingReview')}</li>
              )}
              {status === OperatorRequestStatus.APROBADA && (
                <li>
                  • {justReviewed === 'APROBADA' ? t('requestDetail.now') : formatShortDate(request.reviewedAt)} ·{' '}
                  {t('myRequest.approved')}
                </li>
              )}
              {status === OperatorRequestStatus.RECHAZADA && (
                <li>
                  • {justReviewed === 'RECHAZADA' ? t('requestDetail.now') : formatShortDate(request.reviewedAt)} ·{' '}
                  {t('myRequest.rejected')}
                </li>
              )}
            </ul>
          </AdminCard>
        </div>
      </div>

      {dialog === 'approve' && (
        <Dialog title={t('requestDetail.approveTitle')} onClose={() => setDialog(null)}>
          <p className="mt-3 text-sm text-muted">
            {t('requestDetail.approveText', { name: request.name, business: request.business })}
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setDialog(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button disabled={isSubmitting} onClick={confirmApprove}>
              {isSubmitting ? t('requestDetail.approving') : t('requestDetail.confirmApprove')}
            </Button>
          </div>
        </Dialog>
      )}

      {dialog === 'reject' && (
        <Dialog title={t('requestDetail.reject')} onClose={() => setDialog(null)}>
          <p className="mt-3 text-sm text-muted">
            {t('requestDetail.rejectText', { name: request.name })}
          </p>
          <div className="mt-4 flex items-center gap-2">
            <label htmlFor="dialog-reason" className="text-sm font-bold text-ink">
              {t('requestDetail.reason')}
            </label>
            <Pill tone="danger">{t('requestDetail.required')}</Pill>
          </div>
          <textarea
            id="dialog-reason"
            rows="3"
            value={reason}
            disabled={isSubmitting}
            aria-invalid={Boolean(reasonError)}
            onChange={(event) => {
              setReason(event.target.value)
              setReasonError('')
            }}
            className="mt-2 w-full rounded-xl border border-mist bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 aria-invalid:border-danger"
          />
          {reasonError && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {reasonError}
            </p>
          )}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setDialog(null)}
            >
              {t('common.cancel')}
            </Button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={confirmReject}
              className="rounded-xl bg-danger px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-danger/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 disabled:opacity-50"
            >
              {isSubmitting ? t('requestDetail.rejecting') : t('requestDetail.reject')}
            </button>
          </div>
        </Dialog>
      )}

      {previewDoc && (
        <Dialog title={previewDoc.label} onClose={() => setPreviewDoc(null)}>
          <div className="mt-3 overflow-hidden rounded-xl border border-mist bg-canvas">
            <img
              src={previewDoc.imageUrl}
              alt={previewDoc.label}
              className="max-h-[70vh] w-full object-contain"
            />
          </div>
          <p className="mt-2 truncate text-xs text-muted">{previewDoc.reference}</p>
          <div className="mt-4 flex justify-end gap-2">
            <a
              href={previewDoc.imageUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-mist px-4 py-2 text-xs font-semibold text-brand hover:bg-canvas"
            >
              {t('requestDoc.openNewTab')}
            </a>
            <Button variant="outline" onClick={() => setPreviewDoc(null)}>
              {t('common.close')}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}

export default RequestDetail
