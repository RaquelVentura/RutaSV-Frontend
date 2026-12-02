import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Dialog from '../../components/ui/Dialog.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Input from '../../components/forms/Input.jsx'
import Select from '../../components/forms/Select.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import Pill from '../../components/ui/Pill.jsx'
import {
  cancelReservation,
  completeReservation,
  confirmReservation,
  createInPersonReservation,
  getMyAvailabilities,
  getOperatorReservations,
  rejectReservation,
} from '../../lib/bookingApi.js'
import { extractApiError, getMyExperiences } from '../../lib/catalogApi.js'
import {
  formatCurrency,
  formatDateReadable,
  formatDateTimeReadable,
  paymentStatusMeta,
  reservationStatusMeta,
} from '../../lib/formatters.js'
import { notify } from '../../lib/notify.js'

const filterOptions = [
  { value: '', label: 'Estado: todas' },
  { value: 'PENDIENTE', label: 'Pendientes' },
  { value: 'CONFIRMADA', label: 'Confirmadas' },
  { value: 'PENDIENTE_DECISION', label: 'Pendiente de decisión' },
  { value: 'COMPLETADA', label: 'Completadas' },
  { value: 'CANCELADA', label: 'Canceladas' },
  { value: 'RECHAZADA', label: 'Rechazadas' },
]

function OperatorReservations() {
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [order, setOrder] = useState('antiguas')
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorBanner, setErrorBanner] = useState('')
  const [busyId, setBusyId] = useState('')

  // Modal reserva presencial (RF-O12 / RN-19)
  const [showInPersonModal, setShowInPersonModal] = useState(false)
  const [experiences, setExperiences] = useState([])
  const [availabilities, setAvailabilities] = useState([])
  const [inPersonForm, setInPersonForm] = useState({
    experienceId: '',
    availabilityId: '',
    peopleCount: '1',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    specialNotes: '',
  })
  const [submittingInPerson, setSubmittingInPerson] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  function loadReservations() {
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    let cancelled = false
    async function fetchItems() {
      try {
        const response = await getOperatorReservations({
          pageNumber: 1,
          pageSize: 100,
          status: statusFilter || undefined,
          search: search.trim() || undefined,
        })
        if (!cancelled) {
          setErrorBanner('')
          setReservations(response?.data ?? [])
        }
      } catch (error) {
        if (!cancelled) {
          setErrorBanner(extractApiError(error, 'No se pudieron cargar las reservas.').message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchItems()
    return () => {
      cancelled = true
    }
  }, [statusFilter, search, reloadKey])

  // Orden por fecha de registro: así se sigue la secuencia en la que fueron llegando.
  const ordered = useMemo(() => {
    const list = [...reservations].sort(
      (a, b) => new Date(a.createdAt ?? 0).getTime() - new Date(b.createdAt ?? 0).getTime(),
    )
    return order === 'recientes' ? list.reverse() : list
  }, [reservations, order])

  async function openInPersonModal() {
    setShowInPersonModal(true)
    try {
      const [expRes, slots] = await Promise.all([
        getMyExperiences({ pageNumber: 1, pageSize: 100 }),
        getMyAvailabilities(),
      ])
      const expItems = expRes?.data ?? []
      const openSlots = (slots ?? []).filter((s) => s.status === 'ABIERTA' && s.availableSpots > 0)
      setExperiences(expItems)
      setAvailabilities(openSlots)
      const defaultExp = expItems[0]?.id ?? ''
      const defaultSlot = openSlots.find((s) => s.experienceId === defaultExp)?.id ?? ''
      setInPersonForm((prev) => ({
        ...prev,
        experienceId: defaultExp,
        availabilityId: defaultSlot,
      }))
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  async function handleCreateInPerson(event) {
    event.preventDefault()
    if (!inPersonForm.experienceId || !inPersonForm.availabilityId || !inPersonForm.contactName.trim() || !inPersonForm.contactPhone.trim()) {
      notify.error('Completa experiencia, sesión, nombre y teléfono del visitante.')
      return
    }
    setSubmittingInPerson(true)
    try {
      const created = await createInPersonReservation({
        experienceId: inPersonForm.experienceId,
        availabilityId: inPersonForm.availabilityId,
        peopleCount: Number(inPersonForm.peopleCount || 1),
        contactName: inPersonForm.contactName.trim(),
        contactPhone: inPersonForm.contactPhone.trim(),
        contactEmail: inPersonForm.contactEmail.trim() || null,
        specialNotes: inPersonForm.specialNotes.trim() || null,
      })
      notify.success(`Reserva presencial ${created.reservationCode} registrada.`)
      setShowInPersonModal(false)
      setInPersonForm({
        experienceId: '',
        availabilityId: '',
        peopleCount: '1',
        contactName: '',
        contactPhone: '',
        contactEmail: '',
        specialNotes: '',
      })
      await loadReservations()
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setSubmittingInPerson(false)
    }
  }

  async function handleConfirm(res) {
    setBusyId(res.id)
    try {
      await confirmReservation(res.id)
      notify.success(`Reserva ${res.reservationCode} confirmada.`)
      await loadReservations()
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setBusyId('')
    }
  }

  async function handleReject(res) {
    const reason = window.prompt(
      `Motivo para rechazar la reserva ${res.reservationCode} (generará reembolso automático del 100 %):`,
      'Sin guía disponible para este horario',
    )
    if (!reason || !reason.trim()) return
    setBusyId(res.id)
    try {
      const updated = await rejectReservation(res.id, reason.trim())
      notify.success(
        `Reserva rechazada. Ticket de reembolso 100 %: ${updated.refund?.refundCode ?? ''}`,
      )
      await loadReservations()
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setBusyId('')
    }
  }

  async function handleComplete(res) {
    setBusyId(res.id)
    try {
      await completeReservation(res.id)
      notify.success(`Reserva ${res.reservationCode} marcada como completada.`)
      await loadReservations()
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setBusyId('')
    }
  }

  async function handleOperatorCancel(res) {
    const reason = window.prompt(
      `Motivo para cancelar la reserva ${res.reservationCode} (reembolso del 100 % al visitante):`,
      'Cancelación operativa',
    )
    if (reason === null) return
    setBusyId(res.id)
    try {
      const updated = await cancelReservation(res.id, reason)
      notify.success(
        `Reserva cancelada. Ticket de reembolso: ${updated.refund?.refundCode ?? ''}`,
      )
      await loadReservations()
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setBusyId('')
    }
  }

  const matchingSlots = availabilities.filter((s) => s.experienceId === inPersonForm.experienceId)

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">Historial de Reservas</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Consulta las reservas y los detalles de tus viajeros. Confirma, rechaza, completa o cancela con control de cupos.
          </p>
        </div>
        <button
          type="button"
          onClick={openInPersonModal}
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
        >
          + Reserva presencial
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterSelect
          label="Filtrar reservas por estado"
          options={filterOptions}
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="min-h-12 md:w-56"
        />

        <FilterSelect
          label="Orden de las reservas"
          options={[
            { value: 'antiguas', label: 'Orden: más antiguas primero' },
            { value: 'recientes', label: 'Orden: más recientes primero' },
          ]}
          value={order}
          onChange={(event) => setOrder(event.target.value)}
          className="min-h-12 md:w-64"
        />

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar código, visitante o experiencia..."
          aria-label="Buscar reservas"
          className="w-full rounded-xl border border-mist bg-surface px-3.5 py-2 text-sm text-ink sm:w-72"
        />
      </div>

      {errorBanner && (
        <FloatingNotice key={errorBanner} tone="error">
          {errorBanner}
        </FloatingNotice>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl border border-mist bg-surface" />
          ))}
        </div>
      ) : reservations.length === 0 ? (
        <EmptyState description="No se encontraron reservas con los criterios actuales." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-mist bg-surface">
          <table className="w-full min-w-[960px] text-left text-sm" aria-label="Reservas">
            <thead className="border-b border-mist bg-canvas text-xs uppercase text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">#</th>
                <th scope="col" className="px-4 py-3">Reserva</th>
                <th scope="col" className="px-4 py-3">Viajero</th>
                <th scope="col" className="px-4 py-3">Experiencia</th>
                <th scope="col" className="px-4 py-3">Actividad</th>
                <th scope="col" className="px-4 py-3">Personas</th>
                <th scope="col" className="px-4 py-3">Total</th>
                <th scope="col" className="px-4 py-3">Estado</th>
                <th scope="col" className="px-4 py-3">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist">
              {ordered.map((res, index) => {
                const st = reservationStatusMeta[res.status] ?? { label: res.status, tone: 'neutral' }
                const pay = paymentStatusMeta[res.paymentStatus] ?? { label: res.paymentStatus, tone: 'neutral' }
                const isBusy = busyId === res.id

                return (
                  <tr key={res.id} className="align-top">
                    <td className="px-4 py-3 text-xs font-semibold text-muted">{index + 1}</td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold text-brand">{res.reservationCode}</p>
                      <p className="mt-1 text-xs text-muted">
                        Registrada {formatDateTimeReadable(res.createdAt)}
                      </p>
                      <span className="mt-1 inline-block rounded-full bg-canvas px-2 py-0.5 text-[11px] font-semibold text-muted">
                        {res.source}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{res.contactName}</p>
                      <p className="mt-1 text-xs text-muted">
                        {[res.contactEmail, res.contactPhone].filter(Boolean).join(' · ')}
                      </p>
                      {res.specialNotes && <p className="mt-1 text-xs italic text-muted">Nota: {res.specialNotes}</p>}
                    </td>
                    <td className="px-4 py-3 font-medium text-ink">{res.experienceTitle}</td>
                    <td className="px-4 py-3 text-muted">
                      {formatDateReadable(res.activityDate)}
                      <span className="block text-xs">
                        {res.startTime}
                        {res.endTime ? ` – ${res.endTime}` : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink">{res.peopleCount}</td>
                    <td className="px-4 py-3 font-semibold text-ink">{formatCurrency(res.total, res.currency)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <Pill tone={st.tone}>{st.label}</Pill>
                        <Pill tone={pay.tone}>{pay.label}</Pill>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {res.status === 'PENDIENTE' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleConfirm(res)}
                              className="rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-50"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReject(res)}
                              className="rounded-full border border-danger/40 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"
                            >
                              Rechazar
                            </button>
                          </>
                        )}
                        {res.status === 'CONFIRMADA' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleComplete(res)}
                              className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Completar
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleOperatorCancel(res)}
                              className="rounded-full border border-danger/40 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"
                            >
                              Cancelar (100 %)
                            </button>
                          </>
                        )}
                        {res.refund && (
                          <Link
                            to={`/operador/reservas/reembolso/${res.refund.refundCode}`}
                            className="rounded-full border border-brand px-3 py-1.5 text-xs font-bold text-brand hover:bg-brand hover:text-white"
                          >
                            Ticket {res.refund.refundCode}
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal reserva presencial */}
      {showInPersonModal && (
        <Dialog title="Nueva reserva presencial (RF-O12)" size="lg" onClose={() => setShowInPersonModal(false)}>
          <form onSubmit={handleCreateInPerson} className="mt-4 space-y-4">
            <p className="text-xs text-muted">
              Descuenta cupos en tiempo real y queda confirmada de inmediato.
            </p>

            <div>
              <label htmlFor="ip-exp" className="mb-1 block text-xs font-semibold text-muted">
                Experiencia *
              </label>
              <Select size="sm"
                id="ip-exp"
                required
                value={inPersonForm.experienceId}
                onChange={(e) => {
                  const expId = e.target.value
                  const firstSlot = availabilities.find((s) => s.experienceId === expId)?.id ?? ''
                  setInPersonForm((prev) => ({ ...prev, experienceId: expId, availabilityId: firstSlot }))
                }}
               
              >
                <option value="">Selecciona una experiencia</option>
                {experiences.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.title}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label htmlFor="ip-slot" className="mb-1 block text-xs font-semibold text-muted">
                Sesión disponible *
              </label>
              <Select size="sm"
                id="ip-slot"
                required
                value={inPersonForm.availabilityId}
                onChange={(e) => setInPersonForm((prev) => ({ ...prev, availabilityId: e.target.value }))}
               
              >
                <option value="">Selecciona fecha y hora</option>
                {matchingSlots.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {slot.date} · {slot.startTime} ({slot.availableSpots} cupos · ${slot.effectivePrice})
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ip-name" className="mb-1 block text-xs font-semibold text-muted">
                  Nombre del visitante *
                </label>
                <Input size="sm"
                  id="ip-name"
                  type="text"
                  required
                  value={inPersonForm.contactName}
                  onChange={(e) => setInPersonForm((prev) => ({ ...prev, contactName: e.target.value }))}
                 
                />
              </div>
              <div>
                <label htmlFor="ip-phone" className="mb-1 block text-xs font-semibold text-muted">
                  Teléfono *
                </label>
                <Input size="sm"
                  id="ip-phone"
                  type="tel"
                  required
                  value={inPersonForm.contactPhone}
                  onChange={(e) => setInPersonForm((prev) => ({ ...prev, contactPhone: e.target.value }))}
                 
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ip-people" className="mb-1 block text-xs font-semibold text-muted">
                  Personas *
                </label>
                <Input size="sm"
                  id="ip-people"
                  type="number"
                  min="1"
                  required
                  value={inPersonForm.peopleCount}
                  onChange={(e) => setInPersonForm((prev) => ({ ...prev, peopleCount: e.target.value }))}
                 
                />
              </div>
              <div>
                <label htmlFor="ip-email" className="mb-1 block text-xs font-semibold text-muted">
                  Correo (opcional)
                </label>
                <Input size="sm"
                  id="ip-email"
                  type="email"
                  value={inPersonForm.contactEmail}
                  onChange={(e) => setInPersonForm((prev) => ({ ...prev, contactEmail: e.target.value }))}
                 
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowInPersonModal(false)}
                className="rounded-full border border-mist px-4 py-2 text-sm font-semibold text-ink"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submittingInPerson}
                className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                {submittingInPerson ? 'Registrando...' : 'Registrar reserva'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}

export default OperatorReservations
