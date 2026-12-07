import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Dialog from '../../components/ui/Dialog.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Textarea from '../../components/forms/Textarea.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import Pill from '../../components/ui/Pill.jsx'
import MiActividadShell from '../../components/tourist/MiActividadShell.jsx'
import ReviewReservationModal from '../../components/tourist/ReviewReservationModal.jsx'
import {
  cancelReservation,
  getCancelPreview,
  getIncidentOptions,
  getMyReservations,
  resolveIncident,
} from '../../lib/bookingApi.js'
import { extractApiError } from '../../lib/catalogApi.js'
import { getMyReviews, hasReservationSessionEnded } from '../../lib/reviewsApi.js'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'
import {
  formatCurrency,
  formatDateReadable,
  formatDateTimeReadable,
  paymentStatusMeta,
  refundStatusMeta,
  reservationStatusMeta,
} from '../../lib/formatters.js'
import { notify } from '../../lib/notify.js'

const filterOptions = [
  { value: '', label: 'Estado: todas' },
  { value: 'PENDIENTE', label: 'Pendientes' },
  { value: 'CONFIRMADA', label: 'Confirmadas' },
  { value: 'PENDIENTE_DECISION', label: 'Acción requerida' },
  { value: 'COMPLETADA', label: 'Completadas' },
  { value: 'CANCELADA', label: 'Canceladas' },
]

function ActivityReservations() {
  const [statusFilter, setStatusFilter] = useState('')
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [expandedHistoryId, setExpandedHistoryId] = useState('')

  // Modal de cancelación con cálculo de reembolso (RN-07 / RN-08)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelPreview, setCancelPreview] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelSubmitting, setCancelSubmitting] = useState(false)

  // Modal de resolución de incidencia (RN-21)
  const [incidentTarget, setIncidentTarget] = useState(null)
  const [incidentOptions, setIncidentOptions] = useState([])
  const [selectedNewSlotId, setSelectedNewSlotId] = useState('')
  const [incidentLoading, setIncidentLoading] = useState(false)
  const [incidentSubmitting, setIncidentSubmitting] = useState(false)
  const [reviewsByReservationId, setReviewsByReservationId] = useState({})
  const [reviewTarget, setReviewTarget] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  function loadReservations() {
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    let cancelled = false
    async function fetchItems() {
      try {
        const [reservationsResult, reviewsResult] = await Promise.allSettled([
          getMyReservations({
            pageNumber: 1,
            pageSize: 50,
            status: statusFilter || undefined,
          }),
          getMyReviews(),
        ])

        if (reservationsResult.status === 'rejected') {
          throw reservationsResult.reason
        }

        if (!cancelled) {
          setErrorMessage('')
          setReservations(reservationsResult.value?.data ?? [])

          if (reviewsResult.status === 'fulfilled' && Array.isArray(reviewsResult.value)) {
            const byReservation = {}
            for (const review of reviewsResult.value) {
              if (review?.reservationId) {
                byReservation[review.reservationId] = review
              }
            }
            setReviewsByReservationId(byReservation)
          }
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(extractApiError(error, 'No se pudo cargar tu historial de reservas.').message)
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

  async function openCancelModal(reservation) {
    setCancelTarget(reservation)
    setCancelPreview(null)
    setCancelReason('')
    try {
      const preview = await getCancelPreview(reservation.id)
      setCancelPreview(preview)
    } catch (error) {
      notify.error(extractApiError(error, 'No se pudo consultar la política de cancelación.').message)
      setCancelTarget(null)
    }
  }

  async function confirmCancellation() {
    if (!cancelTarget) return
    setCancelSubmitting(true)
    try {
      const updated = await cancelReservation(cancelTarget.id, cancelReason)
      notify.success(
        updated.refund
          ? `Reserva cancelada. Ticket de reembolso: ${updated.refund.refundCode} (${updated.refund.percentage} %).`
          : 'Reserva cancelada y cupos liberados.',
      )
      setCancelTarget(null)
      await loadReservations()
    } catch (error) {
      notify.error(extractApiError(error, 'No se pudo cancelar la reserva.').message)
    } finally {
      setCancelSubmitting(false)
    }
  }

  async function openIncidentModal(reservation) {
    setIncidentTarget(reservation)
    setIncidentOptions([])
    setSelectedNewSlotId('')
    setIncidentLoading(true)
    try {
      const opts = await getIncidentOptions(reservation.id)
      setIncidentOptions(opts)
      setSelectedNewSlotId(opts[0]?.id ?? '')
    } catch (error) {
      notify.error(extractApiError(error, 'No se pudieron cargar opciones de reagendamiento.').message)
    } finally {
      setIncidentLoading(false)
    }
  }

  async function handleResolveIncident(action) {
    if (!incidentTarget) return
    if (action === 'REAGENDAR' && !selectedNewSlotId) {
      notify.error('Selecciona una fecha disponible para reagendar.')
      return
    }
    setIncidentSubmitting(true)
    try {
      const updated = await resolveIncident(incidentTarget.id, {
        action,
        newAvailabilityId: action === 'REAGENDAR' ? selectedNewSlotId : null,
      })
      notify.success(
        action === 'REAGENDAR'
          ? `Reserva ${updated.reservationCode} reagendada correctamente.`
          : `Reembolso del 100 % solicitado (${updated.refund?.refundCode ?? ''}).`,
      )
      setIncidentTarget(null)
      await loadReservations()
    } catch (error) {
      notify.error(extractApiError(error, 'No se pudo resolver la incidencia.').message)
    } finally {
      setIncidentSubmitting(false)
    }
  }

  function handleReviewSubmitted(createdReview) {
    if (createdReview?.reservationId) {
      setReviewsByReservationId((prev) => ({
        ...prev,
        [createdReview.reservationId]: createdReview,
      }))
      setReservations((prev) =>
        prev.map((item) =>
          item.id === createdReview.reservationId && item.status === 'CONFIRMADA'
            ? { ...item, status: 'COMPLETADA' }
            : item,
        ),
      )
    }
    setReviewTarget(null)
    notify.success('¡Gracias! Tu reseña se publicó correctamente.')
  }

  return (
    <MiActividadShell>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Historial de reservas</h2>
        <FilterSelect
          label="Filtrar reservas por estado"
          options={filterOptions}
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="min-h-12 md:w-56"
        />
      </div>

      {errorMessage && (
        <FloatingNotice key={errorMessage} tone="error">
          {errorMessage}
        </FloatingNotice>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl border border-mist bg-surface" />
          ))}
        </div>
      ) : reservations.length === 0 ? (
        <EmptyState
          title="No tienes reservas en esta vista"
          description="Explora nuestras experiencias en El Salvador y reserva tu próxima aventura."
          action={{ to: '/experiencias', label: 'Explorar catálogo' }}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {reservations.map((res) => {
            const st = reservationStatusMeta[res.status] ?? { label: res.status, tone: 'neutral' }
            const pay = paymentStatusMeta[res.paymentStatus] ?? { label: res.paymentStatus, tone: 'neutral' }
            const sessionEnded = hasReservationSessionEnded(res)
            const canCancel = (res.status === 'PENDIENTE' || res.status === 'CONFIRMADA') && !sessionEnded
            const isDecisionPending = res.status === 'PENDIENTE_DECISION'
            const existingReview = reviewsByReservationId[res.id] ?? null
            const canReview =
              (res.status === 'COMPLETADA' || (res.status === 'CONFIRMADA' && sessionEnded)) &&
              !existingReview
            const isExpanded = expandedHistoryId === res.id

            return (
              <article
                key={res.id}
                className="flex flex-col rounded-xl border border-mist bg-surface p-5"
              >
                <div className="flex flex-col gap-4">
                  {res.experienceCoverImageUrl ? (
                    <img
                      src={resolveMediaUrl(res.experienceCoverImageUrl)}
                      alt={res.experienceTitle}
                      className="h-[190px] w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="grid h-[190px] w-full place-items-center rounded-xl bg-info-soft text-sm font-semibold text-muted">
                      Sin foto
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand">
                        {res.reservationCode}
                      </span>
                      <Pill tone={st.tone}>{st.label}</Pill>
                      <Pill tone={pay.tone}>{pay.label}</Pill>
                    </div>

                    <h2 className="text-lg font-bold text-ink">
                      <Link to={`/experiencias/${res.experienceSlug}`} className="hover:text-brand">
                        {res.experienceTitle}
                      </Link>
                    </h2>

                    <p className="text-sm text-muted">
                      {formatDateReadable(res.activityDate)} · {res.startTime}
                      {res.endTime ? ` – ${res.endTime}` : ''} · {res.peopleCount}{' '}
                      {res.peopleCount === 1 ? 'persona' : 'personas'} ·{' '}
                      <strong className="text-ink">{formatCurrency(res.total, res.currency)}</strong>
                    </p>

                    {res.refund && (
                      <div className="rounded-xl border border-brand/20 bg-info-soft p-3 text-xs text-ink">
                        <span className="font-bold">Reembolso {res.refund.refundCode}:</span>{' '}
                        {res.refund.percentage} % ({formatCurrency(res.refund.amount, res.refund.currency)}) —{' '}
                        <strong>{refundStatusMeta[res.refund.status]?.label ?? res.refund.status}</strong>
                      </div>
                    )}

                    {isDecisionPending && res.activeIncident && (
                      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                        <p className="font-bold">
                          Acción requerida (RN-21): la sesión o experiencia fue modificada/cancelada.
                        </p>
                        <p className="mt-1">
                          Tienes hasta el{' '}
                          <strong>{formatDateTimeReadable(res.activeIncident.decisionDeadline)}</strong> para
                          elegir entre reagendar al mismo precio o recibir reembolso del 100 %.
                        </p>
                        <button
                          type="button"
                          onClick={() => openIncidentModal(res)}
                          className="mt-2.5 rounded-full bg-amber-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-800"
                        >
                          Elegir reagendar o reembolso 100 %
                        </button>
                      </div>
                    )}

                    {existingReview && (
                      <div
                        data-testid={`reservation-review-${res.id}`}
                        className="rounded-xl border border-brand/20 bg-info-soft/70 p-3.5 text-xs text-ink"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-brand">Tu valoración</span>
                          <span
                            className="font-bold tracking-wide text-amber-600"
                            aria-label={`${existingReview.rating} de 5 estrellas`}
                          >
                            {'★'.repeat(Math.min(5, Math.max(1, Number(existingReview.rating || 0))))}
                            {'☆'.repeat(5 - Math.min(5, Math.max(1, Number(existingReview.rating || 0))))}
                          </span>
                        </div>
                        {existingReview.title && (
                          <p className="mt-1.5 font-semibold text-ink">{existingReview.title}</p>
                        )}
                        {existingReview.comment && (
                          <p className="mt-1 leading-5 text-muted">{existingReview.comment}</p>
                        )}
                        {existingReview.operatorReply && (
                          <div className="mt-2.5 rounded-lg border border-black/10 bg-surface p-2.5">
                            <p className="font-bold text-ink">Respuesta del operador</p>
                            <p className="mt-0.5 text-muted">{existingReview.operatorReply}</p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Link
                        to={`/turista/reservar/confirmacion?id=${res.id}`}
                        state={{ reservation: res }}
                        className="text-xs font-semibold text-brand hover:underline"
                      >
                        Ver comprobante
                      </Link>

                      <button
                        type="button"
                        onClick={() => setExpandedHistoryId(isExpanded ? '' : res.id)}
                        className="text-xs font-semibold text-muted hover:text-ink"
                      >
                        {isExpanded ? 'Ocultar historial' : `Ver historial (${res.history?.length ?? 0})`}
                      </button>

                      {canReview && (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(res)}
                          className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-white transition hover:bg-brand-dark"
                        >
                          <span aria-hidden="true">★</span>
                          Calificar experiencia
                        </button>
                      )}

                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => openCancelModal(res)}
                          className="ml-auto rounded-full border border-danger/40 px-3.5 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft"
                        >
                          Cancelar reserva
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded && res.history?.length > 0 && (
                  <div className="mt-4 border-t border-mist pt-4">
                    <p className="text-xs font-bold uppercase text-muted">Bitácora de estados</p>
                    <ul className="mt-2 space-y-2 text-xs">
                      {res.history.map((h) => (
                        <li key={h.id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-canvas px-3 py-2">
                          <span>
                            <strong>{h.newStatus}</strong>
                            {h.notes ? ` — ${h.notes}` : ''}
                          </span>
                          <span className="text-muted">{formatDateTimeReadable(h.createdAt)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      {/* Modal de cancelación */}
      {cancelTarget && (
        <Dialog title={`Cancelar reserva ${cancelTarget.reservationCode}`} size="md" onClose={() => setCancelTarget(null)}>
          <div className="mt-4 space-y-4">
            {!cancelPreview ? (
              <p className="text-sm text-muted">Calculando política de reembolso...</p>
            ) : (
              <>
                <div className="rounded-xl bg-info-soft p-4 text-sm">
                  <p className="font-semibold text-ink">{cancelPreview.policyDescription}</p>
                  <p className="mt-2 text-xs text-muted">
                    Reembolso estimado:{' '}
                    <strong className="text-brand">
                      {cancelPreview.refundPercentage} % (
                      {formatCurrency(cancelPreview.refundAmount, cancelPreview.currency)})
                    </strong>
                  </p>
                </div>

                <div>
                  <label htmlFor="cancel-reason" className="mb-1 block text-xs font-semibold text-muted">
                    Motivo de cancelación (opcional)
                  </label>
                  <Textarea size="sm"
                    id="cancel-reason"
                    rows={3}
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Ej. Cambio de itinerario"
                   
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCancelTarget(null)}
                    className="rounded-full border border-mist px-4 py-2 text-sm font-semibold text-ink"
                  >
                    Mantener reserva
                  </button>
                  <button
                    type="button"
                    disabled={!cancelPreview.canCancel || cancelSubmitting}
                    onClick={confirmCancellation}
                    className="rounded-full bg-danger px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
                  >
                    {cancelSubmitting ? 'Cancelando...' : 'Confirmar cancelación'}
                  </button>
                </div>
              </>
            )}
          </div>
        </Dialog>
      )}

      {/* Modal para calificar experiencia completada (RF-V08 / RN-10) */}
      {reviewTarget && (
        <ReviewReservationModal
          reservation={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onSubmitted={handleReviewSubmitted}
        />
      )}

      {/* Modal de decisión RN-21 */}
      {incidentTarget && (
        <Dialog title={`Decide qué hacer con tu reserva ${incidentTarget.reservationCode}`} size="lg" onClose={() => setIncidentTarget(null)}>
          <div className="mt-4 space-y-4">            <p className="text-sm text-muted">
              Puedes reagendar en otra sesión disponible del mismo operador con igual precio unitario (
              {formatCurrency(incidentTarget.unitPrice, incidentTarget.currency)}) o solicitar reembolso del 100 %.
            </p>

            {incidentLoading ? (
              <p className="text-sm text-muted">Buscando horarios compatibles...</p>
            ) : incidentOptions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-mist bg-canvas p-4 text-sm text-muted">
                No hay sesiones alternativas disponibles al mismo precio en este momento. Puedes solicitar tu reembolso del 100 %.
              </div>
            ) : (
              <div className="max-h-56 space-y-2 overflow-y-auto">
                {incidentOptions.map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm ${
                      selectedNewSlotId === opt.id
                        ? 'border-brand bg-info-soft'
                        : 'border-mist bg-canvas'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="incidentSlot"
                        checked={selectedNewSlotId === opt.id}
                        onChange={() => setSelectedNewSlotId(opt.id)}
                      />
                      <div>
                        <p className="font-semibold text-ink">{opt.experienceTitle}</p>
                        <p className="text-xs text-muted">
                          {formatDateReadable(opt.date)} · {opt.startTime} ({opt.availableSpots} cupos)
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-brand">
                      {formatCurrency(opt.effectivePrice, opt.currency)}
                    </span>
                  </label>
                ))}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIncidentTarget(null)}
                className="rounded-full border border-mist px-4 py-2 text-sm font-semibold text-ink"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={incidentSubmitting}
                onClick={() => handleResolveIncident('REEMBOLSAR')}
                className="rounded-full border border-danger px-4 py-2 text-sm font-bold text-danger hover:bg-danger-soft disabled:opacity-50"
              >
                Pedir reembolso 100 %
              </button>
              <button
                type="button"
                disabled={incidentSubmitting || !selectedNewSlotId}
                onClick={() => handleResolveIncident('REAGENDAR')}
                className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                Reagendar selección
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </MiActividadShell>
  )
}

export default ActivityReservations
