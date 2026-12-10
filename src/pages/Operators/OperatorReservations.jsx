import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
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
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'
import usePanelSearch from '../../lib/usePanelSearch.js'

const filterValues = ['', 'PENDIENTE', 'CONFIRMADA', 'PENDIENTE_DECISION', 'COMPLETADA', 'CANCELADA', 'RECHAZADA']

function OperatorReservations() {
  const { t } = useTranslation()
  const filterOptions = filterValues.map((value) => ({
    value,
    label: t(value ? `operatorReservations.filter${value}` : 'operatorReservations.filterAll'),
  }))
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = usePanelSearch()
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
          setErrorBanner(extractApiError(error, t('operatorReservations.loadError')).message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchItems()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      notify.error(t('operatorReservations.inPersonRequired'))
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
      notify.success(t('operatorReservations.inPersonCreated', { code: created.reservationCode }))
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
      notify.success(t('operatorReservations.confirmed', { code: res.reservationCode }))
      await loadReservations()
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setBusyId('')
    }
  }

  async function handleReject(res) {
    const reason = window.prompt(
      t('operatorReservations.rejectPrompt', { code: res.reservationCode }),
      t('operatorReservations.rejectDefault'),
    )
    if (!reason || !reason.trim()) return
    setBusyId(res.id)
    try {
      const updated = await rejectReservation(res.id, reason.trim())
      notify.success(
        t('operatorReservations.rejected', { code: updated.refund?.refundCode ?? '' }),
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
      notify.success(t('operatorReservations.completed', { code: res.reservationCode }))
      await loadReservations()
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setBusyId('')
    }
  }

  async function handleOperatorCancel(res) {
    const reason = window.prompt(
      t('operatorReservations.cancelPrompt', { code: res.reservationCode }),
      t('operatorReservations.cancelDefault'),
    )
    if (reason === null) return
    setBusyId(res.id)
    try {
      const updated = await cancelReservation(res.id, reason)
      notify.success(
        t('operatorReservations.cancelledMsg', { code: updated.refund?.refundCode ?? '' }),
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
          <p className="text-xs font-bold uppercase tracking-wide text-brand">{t('operatorNav.panelTitle')}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{t('operatorReservations.title')}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {t('operatorReservations.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={openInPersonModal}
          className="rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-ink shadow-sm hover:bg-accent-dark"
        >
          {t('operatorReservations.inPerson')}
        </button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterSelect
          label={t('operatorReservations.filterLabel')}
          options={filterOptions}
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="min-h-12 md:w-56"
        />

        <FilterSelect
          label={t('operatorReservations.orderLabel')}
          options={[
            { value: 'antiguas', label: t('operatorReservations.orderOld') },
            { value: 'recientes', label: t('operatorReservations.orderNew') },
          ]}
          value={order}
          onChange={(event) => setOrder(event.target.value)}
          className="min-h-12 md:w-64"
        />

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('operatorReservations.searchPlaceholder')}
          aria-label={t('operatorReservations.searchLabel')}
          className="w-full rounded-xl border border-mist bg-surface px-3.5 py-2 text-sm text-ink sm:w-72"
        />
      </div>

      {errorBanner && (
        <FloatingNotice key={errorBanner} tone="error">
          {errorBanner}
        </FloatingNotice>
      )}

      {loading ? (
        <LoadingIndicator label={t('operatorReservations.loading')} />
      ) : reservations.length === 0 ? (
        <EmptyState description={t('operatorReservations.empty')} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-mist bg-surface">
          <table className="w-full min-w-[960px] text-left text-sm" aria-label={t('operatorReservations.tableLabel')}>
            <thead className="border-b border-mist bg-canvas text-xs uppercase text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">#</th>
                <th scope="col" className="px-4 py-3">{t('operatorReservations.colReservation')}</th>
                <th scope="col" className="px-4 py-3">{t('operatorReservations.colTraveler')}</th>
                <th scope="col" className="px-4 py-3">{t('operatorReservations.colExperience')}</th>
                <th scope="col" className="px-4 py-3">{t('operatorReservations.colActivity')}</th>
                <th scope="col" className="px-4 py-3">{t('operatorReservations.colPeople')}</th>
                <th scope="col" className="px-4 py-3">{t('operatorReservations.colTotal')}</th>
                <th scope="col" className="px-4 py-3">{t('operatorReservations.colStatus')}</th>
                <th scope="col" className="px-4 py-3">{t('operatorReservations.colActions')}</th>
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
                        {t('operatorReservations.registered', { date: formatDateTimeReadable(res.createdAt) })}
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
                      {res.specialNotes && <p className="mt-1 text-xs italic text-muted">{t('operatorReservations.note', { note: res.specialNotes })}</p>}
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
                              className="rounded-xl bg-brand px-3.5 py-1.5 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-50"
                            >
                              {t('operatorReservations.confirm')}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReject(res)}
                              className="rounded-xl border border-danger/40 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"
                            >
                              {t('operatorReservations.reject')}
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
                              {t('operatorReservations.complete')}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleOperatorCancel(res)}
                              className="rounded-xl border border-danger/40 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"
                            >
                              {t('operatorReservations.cancel100')}
                            </button>
                          </>
                        )}
                        {res.refund && (
                          <Link
                            to={`/operador/reservas/reembolso/${res.refund.refundCode}`}
                            className="rounded-xl border border-brand px-3 py-1.5 text-xs font-bold text-brand hover:bg-brand hover:text-white"
                          >
                            {t('operatorReservations.ticket', { code: res.refund.refundCode })}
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
        <Dialog title={t('operatorReservations.modalTitle')} size="lg" onClose={() => setShowInPersonModal(false)}>
          <form onSubmit={handleCreateInPerson} className="mt-4 space-y-4">
            <p className="text-xs text-muted">
              {t('operatorReservations.modalText')}
            </p>

            <div>
              <label htmlFor="ip-exp" className="mb-1 block text-xs font-semibold text-muted">
                {t('operatorReservations.experience')}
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
                <option value="">{t('operatorReservations.chooseExperience')}</option>
                {experiences.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.title}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label htmlFor="ip-slot" className="mb-1 block text-xs font-semibold text-muted">
                {t('operatorReservations.session')}
              </label>
              <Select size="sm"
                id="ip-slot"
                required
                value={inPersonForm.availabilityId}
                onChange={(e) => setInPersonForm((prev) => ({ ...prev, availabilityId: e.target.value }))}
               
              >
                <option value="">{t('operatorReservations.chooseSession')}</option>
                {matchingSlots.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {t('operatorReservations.slotOption', {
                      date: slot.date,
                      time: slot.startTime,
                      spots: slot.availableSpots,
                      price: slot.effectivePrice,
                    })}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ip-name" className="mb-1 block text-xs font-semibold text-muted">
                  {t('operatorReservations.visitorName')}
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
                  {t('operatorReservations.phone')}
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
                  {t('operatorReservations.people')}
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
                  {t('operatorReservations.email')}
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
                className="rounded-xl border border-mist px-4 py-2 text-sm font-semibold text-ink"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={submittingInPerson}
                className="rounded-xl bg-brand px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                {submittingInPerson ? t('operatorReservations.registering') : t('operatorReservations.register')}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}

export default OperatorReservations
