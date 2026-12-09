import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import RequestDocumentCard from '../../components/operator/RequestDocumentCard.jsx'
import DetailItem from '../../components/ui/DetailItem.jsx'
import Dialog from '../../components/ui/Dialog.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import Pill from '../../components/ui/Pill.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import i18n from '../../i18n/index.js'
import {
  extractBackendErrorMessage,
  formatShortDate,
  getMyOperatorRequest,
  normalizeOperatorRequest,
  OperatorRequestStatus,
  StatusMeta,
} from '../../lib/operatorRequests.js'

export default function MyOperatorRequest() {
  const { t } = useTranslation()
  const { user, refreshSession } = useAuth()
  const location = useLocation()
  const [initialRequest] = useState(() =>
    location.state?.request ? normalizeOperatorRequest(location.state.request) : null,
  )
  const noticeMessage = location.state?.notice || ''

  const [request, setRequest] = useState(initialRequest)
  const [loading, setLoading] = useState(!initialRequest)
  const [error, setError] = useState('')
  const [previewDoc, setPreviewDoc] = useState(null)

  useEffect(() => {
    let active = true

    async function loadMyRequest() {
      setError('')
      try {
        const latest = await getMyOperatorRequest()
        if (!active) return
        if (latest) {
          setRequest(latest)
          if (
            latest.status === OperatorRequestStatus.APROBADA &&
            user?.role !== 'OPERADOR' &&
            user?.role !== 'ADMIN'
          ) {
            await refreshSession?.('OPERADOR')
          }
        } else if (!initialRequest) {
          setRequest(null)
        }
      } catch (err) {
        if (!active) return
        if (!initialRequest) {
          setError(
            extractBackendErrorMessage(err, i18n.t('myRequest.loadError')),
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadMyRequest()

    return () => {
      active = false
    }
  }, [initialRequest, refreshSession, user?.role])

  if (loading) {
    return (
      <section role="status" className="py-14 text-center text-sm text-stone-600">
        {t('myRequest.loading')}
      </section>
    )
  }

  if (error && !request) {
    return (
      <section className="w-full space-y-4 px-6 pt-6">
        <FloatingNotice key={error} tone="error">
          {error}
        </FloatingNotice>
        <Link
          to="/operador/solicitud/formulario"
          className="inline-flex items-center justify-center rounded-xl bg-[#087E9A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-800"
        >
          {t('myRequest.goToForm')}
        </Link>
      </section>
    )
  }

  if (!request) {
    return (
      <section className="mx-6 mt-6 rounded-3xl border border-stone-200 bg-white p-8 shadow-xs">
        <span className="inline-block rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold tracking-wide text-[#087E9A] uppercase">
          {t('myRequest.eyebrow')}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-stone-900">
          {t('myRequest.title')}
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          {t('myRequest.intro')}
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <p className="text-xs font-bold text-[#087E9A]">{t('myRequest.step1')}</p>
            <p className="mt-1 text-sm font-bold text-stone-900">{t('myRequest.step1Title')}</p>
            <p className="mt-1 text-xs text-stone-600">
              {t('myRequest.step1Text')}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <p className="text-xs font-bold text-[#087E9A]">{t('myRequest.step2')}</p>
            <p className="mt-1 text-sm font-bold text-stone-900">{t('myRequest.step2Title')}</p>
            <p className="mt-1 text-xs text-stone-600">
              {t('myRequest.step2Text')}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <p className="text-xs font-bold text-[#087E9A]">{t('myRequest.step3')}</p>
            <p className="mt-1 text-sm font-bold text-stone-900">{t('myRequest.step3Title')}</p>
            <p className="mt-1 text-xs text-stone-600">
              {t('myRequest.step3Text')}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            to="/operador/solicitud/formulario"
            className="inline-flex items-center justify-center rounded-xl bg-[#087E9A] px-6 py-3 text-sm font-bold text-white transition hover:bg-cyan-800"
          >
            {t('myRequest.create')}
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            {t('myRequest.backHome')}
          </Link>
        </div>
      </section>
    )
  }

  const status = request.status || OperatorRequestStatus.PENDIENTE
  const pill = StatusMeta[status] ?? StatusMeta.PENDIENTE
  const documents = Array.isArray(request.documents) ? request.documents : []
  const canModify =
    status === OperatorRequestStatus.PENDIENTE ||
    status === OperatorRequestStatus.RECHAZADA

  return (
    <section className="w-full space-y-6 px-6 pt-6">
      {noticeMessage && (
        <FloatingNotice key={noticeMessage} tone="success" duration={7000}>
          <p className="font-semibold">{noticeMessage}</p>
        </FloatingNotice>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
              {t('myRequest.myTitle')}
            </h1>
            <Pill tone={pill.tone}>{pill.label}</Pill>
          </div>
          <p className="mt-1.5 text-sm text-stone-600">
            {t('myRequest.sent', { date: request.sentLong })}
            {request.reviewedAt
              ? t('myRequest.reviewed', { date: formatShortDate(request.reviewedAt) })
              : ''}
          </p>
        </div>

        {canModify && (
          <Link
            to="/operador/solicitud/formulario"
            state={{ request }}
            className="inline-flex items-center justify-center rounded-xl bg-[#087E9A] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-cyan-800"
          >
            {status === OperatorRequestStatus.RECHAZADA
              ? t('myRequest.fixResend')
              : t('myRequest.modify')}
          </Link>
        )}

        {status === OperatorRequestStatus.APROBADA && (
          <Link
            to="/operador"
            className="inline-flex items-center justify-center rounded-xl bg-[#087E9A] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-cyan-800"
          >
            {t('myRequest.goPanel')}
          </Link>
        )}
      </div>

      {status === OperatorRequestStatus.PENDIENTE && (
        <FloatingNotice key="solicitud-en-revision" tone="warning" duration={9000}>
          <p className="font-bold">{t('myRequest.pendingTitle')}</p>
          <p className="mt-1 text-xs sm:text-sm">
            {t('myRequest.pendingBefore')}{' '}
            <strong>{request.tradeName}</strong>
            {t('myRequest.pendingAfter')}
          </p>
        </FloatingNotice>
      )}

      {status === OperatorRequestStatus.RECHAZADA && (
        <FloatingNotice key="solicitud-rechazada" tone="error" duration={9000}>
          <p className="font-bold">{t('myRequest.rejectedTitle')}</p>
          <p className="mt-1 text-xs sm:text-sm">
            {t('myRequest.rejectedText')}
          </p>
        </FloatingNotice>
      )}

      {status === OperatorRequestStatus.APROBADA && (
        <FloatingNotice key="solicitud-aprobada" tone="success" duration={9000}>
          <p className="font-bold">{t('myRequest.approvedTitle')}</p>
          <p className="mt-1 text-xs sm:text-sm">
            <strong>{request.tradeName}</strong> {t('myRequest.approvedText')}
          </p>
        </FloatingNotice>
      )}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-extrabold text-stone-900">{t('myRequest.business')}</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <DetailItem label={t('myRequest.tradeName')}>{request.tradeName}</DetailItem>
              <DetailItem label={t('myRequest.legalName')}>
                {request.legalName || t('myRequest.notSpecified')}
              </DetailItem>
              <DetailItem label={t('myRequest.contactEmail')}>{request.contactEmail}</DetailItem>
              <DetailItem label={t('myRequest.contactPhone')}>{request.phone}</DetailItem>
              {request.whatsapp && (
                <DetailItem label="WhatsApp">{request.whatsapp}</DetailItem>
              )}
              {request.municipalityId && (
                <DetailItem label={t('myRequest.municipalityId')}>{request.municipalityId}</DetailItem>
              )}
              <DetailItem label={t('myRequest.address')}>{request.address}</DetailItem>
              <DetailItem label={t('myRequest.companyStatus')}>{request.companyStatus}</DetailItem>
            </dl>

            <div className="mt-5 border-t border-stone-100 pt-4">
              <p className="text-xs font-medium text-stone-500">{t('myRequest.description')}</p>
              <p className="mt-1 text-sm text-stone-800">{request.description}</p>
            </div>

            {request.message && (
              <div className="mt-4 border-t border-stone-100 pt-4">
                <p className="text-xs font-medium text-stone-500">
                  {t('myRequest.message')}
                </p>
                <p className="mt-1 text-sm text-stone-800">{request.message}</p>
              </div>
            )}

            {request.website && (
              <div className="mt-4 border-t border-stone-100 pt-4">
                <p className="text-xs font-medium text-stone-500">
                  {t('myRequest.website')}
                </p>
                <a
                  href={request.website}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-sm font-semibold text-[#087E9A] hover:underline"
                >
                  {request.website}
                </a>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-stone-900">
                {t('myRequest.documents')}
              </h2>
              <Pill tone="info">{t('myRequest.docCount', { count: documents.length })}</Pill>
            </div>
            {documents.length === 0 ? (
              <p className="mt-3 text-sm text-stone-500">
                {t('myRequest.noDocs')}
              </p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {documents.map((doc) => (
                  <RequestDocumentCard
                    key={doc.id || `${doc.type}-${doc.objectKey || doc.url}`}
                    document={doc}
                    onPreview={setPreviewDoc}
                    viewer="owner"
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-extrabold text-stone-900">{t('myRequest.summary')}</h2>
            <ul className="mt-4 space-y-2.5 text-xs text-stone-600">
              <li>• {request.sentShort} · {t('myRequest.registered')}</li>
              {status === OperatorRequestStatus.PENDIENTE && (
                <li>• {t('myRequest.waiting')}</li>
              )}
              {status === OperatorRequestStatus.APROBADA && (
                <li>
                  • {formatShortDate(request.reviewedAt)} · {t('myRequest.approved')}
                </li>
              )}
              {status === OperatorRequestStatus.RECHAZADA && (
                <li>
                  • {formatShortDate(request.reviewedAt)} · {t('myRequest.rejected')}
                </li>
              )}
            </ul>

            {status === OperatorRequestStatus.RECHAZADA && (
              <div className="mt-4 border-t border-stone-100 pt-4">
                <p className="text-xs font-medium text-stone-500">{t('myRequest.reason')}</p>
                <p className="mt-1 text-sm text-stone-800">
                  {request.rejectionReason || t('myRequest.noReason')}
                </p>
              </div>
            )}

            {canModify && (
              <div className="mt-6 border-t border-stone-100 pt-4">
                <p className="text-xs text-stone-500">
                  {t('myRequest.needChange')}
                </p>
                <Link
                  to="/operador/solicitud/formulario"
                  state={{ request }}
                  className="mt-3 inline-flex w-full items-center justify-center rounded-xl border border-[#087E9A] px-4 py-2.5 text-xs font-bold text-[#087E9A] transition hover:bg-cyan-50"
                >
                  {t('myRequest.editData')}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {previewDoc && (
        <Dialog title={previewDoc.label} onClose={() => setPreviewDoc(null)}>
          <div className="mt-3 overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
            <img
              src={previewDoc.imageUrl}
              alt={previewDoc.label}
              className="max-h-[70vh] w-full object-contain"
            />
          </div>
          <p className="mt-2 truncate text-xs text-stone-500">{previewDoc.reference}</p>
          <div className="mt-4 flex justify-end gap-2">
            <a
              href={previewDoc.imageUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-[#087E9A] hover:bg-stone-50"
            >
              {t('requestDoc.openNewTab')}
            </a>
            <button
              type="button"
              onClick={() => setPreviewDoc(null)}
              className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              {t('common.close')}
            </button>
          </div>
        </Dialog>
      )}
    </section>
  )
}
