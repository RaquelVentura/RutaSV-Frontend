import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { currentLocale } from '../../i18n/index.js'
import Input from '../../components/forms/Input.jsx'
import Select from '../../components/forms/Select.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import Pill from '../../components/ui/Pill.jsx'
import CuposCalendar from '../../components/operator/CuposCalendar.jsx'
import {
  cancelAvailability,
  createAvailability,
  createExperienceSchedule,
  deleteExperienceSchedule,
  generateAvailabilities,
  getExperienceSchedules,
  getMyAvailabilities,
  updateAvailability,
} from '../../lib/bookingApi.js'
import { extractApiError, getMyExperiences } from '../../lib/catalogApi.js'
import {
  availabilityStatusMeta,
  dayOfWeekLabels,
  formatCurrency,
  formatDateReadable,
} from '../../lib/formatters.js'
import { notify } from '../../lib/notify.js'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'

function OperatorAvailability() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const initialExpId = searchParams.get('experiencia') || ''

  const [experiences, setExperiences] = useState([])
  const [selectedExpId, setSelectedExpId] = useState(initialExpId)
  const [availabilities, setAvailabilities] = useState([])
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorBanner, setErrorBanner] = useState('')

  // Formulario nueva sesión
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('12:00')
  const [totalCapacity, setTotalCapacity] = useState('10')
  const [specialPrice, setSpecialPrice] = useState('')
  const [savingSlot, setSavingSlot] = useState(false)

  // Plantilla semanal y generador
  const [schedDay, setSchedDay] = useState('6')
  const [schedStart, setSchedStart] = useState('09:00')
  const [schedCap, setSchedCap] = useState('10')
  const [genFrom, setGenFrom] = useState('')
  const [genTo, setGenTo] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedDate, setSelectedDate] = useState('')

  function loadData() {
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    let cancelled = false
    async function fetchAll() {
      try {
        const [expRes, availList] = await Promise.all([
          getMyExperiences({ pageNumber: 1, pageSize: 100 }),
          getMyAvailabilities({ experienceId: selectedExpId || undefined }),
        ])
        if (cancelled) return
        const expItems = expRes?.data ?? []
        setErrorBanner('')
        setExperiences(expItems)
        setAvailabilities(availList ?? [])

        const activeExpId = selectedExpId || expItems[0]?.id || ''
        if (!selectedExpId && activeExpId) {
          setSelectedExpId(activeExpId)
        }
        if (activeExpId) {
          const scheds = await getExperienceSchedules(activeExpId)
          if (!cancelled) setSchedules(scheds)
        } else {
          setSchedules([])
        }
      } catch (error) {
        if (!cancelled) {
          setErrorBanner(extractApiError(error, t('availabilityPage.loadError')).message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchAll()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedExpId, reloadKey])

  async function handleCreateSlot(event) {
    event.preventDefault()
    if (!selectedExpId || !date || !startTime) {
      notify.error(t('availabilityPage.selectRequired'))
      return
    }
    setSavingSlot(true)
    try {
      await createAvailability(selectedExpId, {
        date,
        startTime,
        endTime: endTime || null,
        totalCapacity: Number(totalCapacity || 10),
        specialPrice: specialPrice !== '' ? Number(specialPrice) : null,
      })
      notify.success(t('availabilityPage.created'))
      setSpecialPrice('')
      await loadData()
    } catch (error) {
      notify.error(extractApiError(error).message)
    } finally {
      setSavingSlot(false)
    }
  }

  async function handleToggleBlock(slot) {
    const nextStatus = slot.status === 'BLOQUEADA' ? 'ABIERTA' : 'BLOQUEADA'
    try {
      await updateAvailability(slot.id, {
        date: slot.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        totalCapacity: slot.totalCapacity,
        specialPrice: slot.specialPrice,
        status: nextStatus,
      })
      notify.success(nextStatus === 'BLOQUEADA' ? t('availabilityPage.blocked') : t('availabilityPage.reopened'))
      await loadData()
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  async function handleCancelSlot(slot) {
    const reason = window.prompt(
      t('availabilityPage.cancelPrompt', { date: slot.date, time: slot.startTime }),
      t('availabilityPage.cancelDefault'),
    )
    if (reason === null) return
    try {
      await cancelAvailability(slot.id, reason)
      notify.success(t('availabilityPage.cancelled'))
      await loadData()
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  async function handleAddSchedule(event) {
    event.preventDefault()
    if (!selectedExpId) return
    try {
      await createExperienceSchedule(selectedExpId, {
        dayOfWeek: Number(schedDay),
        startTime: schedStart,
        endTime: null,
        defaultCapacity: Number(schedCap || 10),
      })
      notify.success(t('availabilityPage.scheduleAdded'))
      await loadData()
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  async function handleDeleteSchedule(scheduleId) {
    try {
      await deleteExperienceSchedule(scheduleId)
      notify.success(t('availabilityPage.scheduleDeleted'))
      await loadData()
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  async function handleGenerateSlots(event) {
    event.preventDefault()
    if (!selectedExpId || !genFrom || !genTo) {
      notify.error(t('availabilityPage.rangeRequired'))
      return
    }
    try {
      const created = await generateAvailabilities(selectedExpId, {
        fromDate: genFrom,
        toDate: genTo,
      })
      notify.success(t('availabilityPage.generated', { count: created.length }))
      await loadData()
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  const calendarRows = availabilities
    .filter((slot) => slot.status !== 'CANCELADA')
    .map((slot) => ({
      id: slot.id,
      date: String(slot.date).slice(0, 10),
      time: slot.startTime,
      experienceId: slot.experienceId,
      available: Number(slot.availableSpots ?? 0),
      capacity: Number(slot.totalCapacity ?? 0),
    }))
  const firstDate = calendarRows.map((row) => row.date).sort()[0]
  const monthBase = firstDate ? new Date(`${firstDate}T00:00:00`) : new Date()
  const calendarMonth = { year: monthBase.getFullYear(), month: monthBase.getMonth() }
  const daySlots = availabilities.filter((slot) => String(slot.date).slice(0, 10) === selectedDate)

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-brand">{t('operatorNav.panelTitle')}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{t('availabilityPage.title')}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {t('availabilityPage.subtitle')}
          </p>
        </div>

        <select
          aria-label={t('availabilityPage.filter')}
          value={selectedExpId}
          onChange={(e) => setSelectedExpId(e.target.value)}
          className="rounded-xl border border-mist bg-surface px-4 py-2.5 text-sm font-semibold text-ink"
        >
          <option value="">{t('availabilityPage.allMine')}</option>
          {experiences.map((exp) => (
            <option key={exp.id} value={exp.id}>
              {exp.title}
            </option>
          ))}
        </select>
      </header>

      {errorBanner && (
        <FloatingNotice key={errorBanner} tone="error">
          {errorBanner}
        </FloatingNotice>
      )}

      <CuposCalendar
        rows={calendarRows}
        selectedDate={selectedDate}
        onSelect={setSelectedDate}
        initialMonth={calendarMonth}
      />

      <section aria-label={t('availabilityPage.selectedDate')} className="rounded-2xl bg-info-soft p-5 lg:p-7">
        {selectedDate ? (
          <>
            <h2 className="text-lg font-bold capitalize text-ink">
              {new Intl.DateTimeFormat(currentLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
                new Date(`${selectedDate}T00:00:00`),
              )}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {daySlots.length === 0
                ? t('availabilityPage.noSessionsDay')
                : t('availabilityPage.sessionsDay', { count: daySlots.length })}
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {daySlots.map((slot) => {
                const st = availabilityStatusMeta[slot.status] ?? { label: slot.status, tone: 'neutral' }
                return (
                  <article key={slot.id} className="flex flex-col justify-between rounded-2xl border border-mist bg-surface p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-base font-bold text-ink">
                        {slot.startTime} · {slot.experienceTitle}
                      </p>
                      <Pill tone={st.tone}>{st.label}</Pill>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-mist pt-4">
                      <span className="text-sm font-semibold text-brand">
                        {t('availabilityPage.spotsAvailable', { available: slot.availableSpots, total: slot.totalCapacity })}
                      </span>
                      {slot.status !== 'CANCELADA' && (
                        <span className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleBlock(slot)}
                            className="rounded-xl border border-mist px-4 py-2 text-sm font-semibold text-ink transition hover:border-brand"
                          >
                            {slot.status === 'BLOQUEADA' ? t('availabilityPage.reopen') : t('availabilityPage.block')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCancelSlot(slot)}
                            aria-label={t('availabilityPage.cancelAt', { time: slot.startTime })}
                            className="rounded-xl border border-mist px-4 py-2 text-sm font-semibold text-danger transition hover:bg-danger-soft"
                          >
                            {t('availabilityPage.cancel')}
                          </button>
                        </span>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">{t('availabilityPage.pickDay')}</p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Crear sesión puntual */}
        <form
          onSubmit={handleCreateSlot}
          className="space-y-4 rounded-2xl border border-mist bg-surface p-6"
        >
          <h2 className="text-lg font-bold text-ink">{t('availabilityPage.addSession')}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="slot-date" className="mb-1 block text-xs font-semibold text-muted">
                {t('availabilityPage.date')}
              </label>
              <Input size="sm"
                id="slot-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
               
              />
            </div>
            <div>
              <label htmlFor="slot-start" className="mb-1 block text-xs font-semibold text-muted">
                {t('availabilityPage.start')}
              </label>
              <Input size="sm"
                id="slot-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
               
              />
            </div>
            <div>
              <label htmlFor="slot-end" className="mb-1 block text-xs font-semibold text-muted">
                {t('availabilityPage.end')}
              </label>
              <Input size="sm"
                id="slot-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
               
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="slot-cap" className="mb-1 block text-xs font-semibold text-muted">
                {t('availabilityPage.capacity')}
              </label>
              <Input size="sm"
                id="slot-cap"
                type="number"
                min="1"
                required
                value={totalCapacity}
                onChange={(e) => setTotalCapacity(e.target.value)}
               
              />
            </div>
            <div>
              <label htmlFor="slot-price" className="mb-1 block text-xs font-semibold text-muted">
                {t('availabilityPage.specialPrice')}
              </label>
              <Input size="sm"
                id="slot-price"
                type="number"
                min="0"
                step="0.01"
                value={specialPrice}
                onChange={(e) => setSpecialPrice(e.target.value)}
                placeholder={t('availabilityPage.specialPlaceholder')}
               
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSlot || !selectedExpId}
            className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-50"
          >
            {savingSlot ? t('availabilityPage.saving') : t('availabilityPage.createSession')}
          </button>
        </form>

        {/* Plantillas semanales y generador */}
        <div className="space-y-4 rounded-2xl border border-mist bg-surface p-6">
          <h2 className="text-lg font-bold text-ink">{t('availabilityPage.templates')}</h2>

          <form onSubmit={handleAddSchedule} className="grid gap-2 sm:grid-cols-4">
            <Select size="xs"
              value={schedDay}
              onChange={(e) => setSchedDay(e.target.value)}
             
            >
              {dayOfWeekLabels.map((label, idx) => (
                <option key={label} value={idx}>
                  {label}
                </option>
              ))}
            </Select>
            <Input size="xs"
              type="time"
              value={schedStart}
              onChange={(e) => setSchedStart(e.target.value)}
             
            />
            <Input size="xs"
              type="number"
              min="1"
              value={schedCap}
              onChange={(e) => setSchedCap(e.target.value)}
              placeholder={t('availabilityPage.spotsPlaceholder')}
             
            />
            <button
              type="submit"
              disabled={!selectedExpId}
              className="rounded-xl bg-ink px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
            >
              {t('availabilityPage.addTemplate')}
            </button>
          </form>

          {schedules.length > 0 && (
            <ul className="space-y-1.5 text-xs">
              {schedules.map((s) => (
                <li key={s.id} className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2">
                  <span>
                    <strong>{dayOfWeekLabels[s.dayOfWeek]}</strong> · {s.startTime} {t('availabilityPage.templateSpots', { count: s.defaultCapacity })}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteSchedule(s.id)}
                    className="font-semibold text-danger hover:underline"
                  >
                    {t('availabilityPage.delete')}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleGenerateSlots} className="grid gap-2 border-t border-mist pt-3 sm:grid-cols-3">
            <Input size="xs"
              type="date"
              value={genFrom}
              onChange={(e) => setGenFrom(e.target.value)}
              aria-label={t('availabilityPage.genFrom')}
             
            />
            <Input size="xs"
              type="date"
              value={genTo}
              onChange={(e) => setGenTo(e.target.value)}
              aria-label={t('availabilityPage.genTo')}
             
            />
            <button
              type="submit"
              disabled={!selectedExpId || schedules.length === 0}
              className="rounded-xl border border-brand px-3 py-2 text-xs font-bold text-brand hover:bg-brand hover:text-white disabled:opacity-40"
            >
              {t('availabilityPage.generate')}
            </button>
          </form>
        </div>
      </div>

      {/* Listado de sesiones */}
      <section className="rounded-2xl border border-mist bg-surface p-6">
        <h2 className="text-lg font-bold text-ink">
          {t('availabilityPage.scheduled', { count: availabilities.length })}
        </h2>

        {loading ? (
          <LoadingIndicator label={t('availabilityPage.loading')} />
        ) : availabilities.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            {t('availabilityPage.empty')}
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-mist text-xs uppercase text-muted">
                <tr>
                  <th className="py-2 pr-4">{t('availabilityPage.colExperience')}</th>
                  <th className="py-2 pr-4">{t('availabilityPage.colDate')}</th>
                  <th className="py-2 pr-4">{t('availabilityPage.colOccupancy')}</th>
                  <th className="py-2 pr-4">{t('availabilityPage.colRate')}</th>
                  <th className="py-2 pr-4">{t('availabilityPage.colStatus')}</th>
                  <th className="py-2">{t('availabilityPage.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mist">
                {availabilities.map((slot) => {
                  const st = availabilityStatusMeta[slot.status] ?? { label: slot.status, tone: 'neutral' }
                  return (
                    <tr key={slot.id}>
                      <td className="py-3 pr-4 font-semibold text-ink">{slot.experienceTitle}</td>
                      <td className="py-3 pr-4 text-muted">
                        {formatDateReadable(slot.date)} · {slot.startTime}
                        {slot.endTime ? ` – ${slot.endTime}` : ''}
                      </td>
                      <td className="py-3 pr-4 text-ink">
                        {t('availabilityPage.free', { reserved: slot.reservedCapacity, total: slot.totalCapacity, available: slot.availableSpots })}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-brand">
                        {formatCurrency(slot.effectivePrice, slot.currency)}
                      </td>
                      <td className="py-3 pr-4">
                        <Pill tone={st.tone}>{st.label}</Pill>
                      </td>
                      <td className="py-3">
                        {slot.status !== 'CANCELADA' && (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleBlock(slot)}
                              className="rounded-xl border border-mist px-3 py-1 text-xs font-semibold text-ink hover:border-brand"
                            >
                              {slot.status === 'BLOQUEADA' ? t('availabilityPage.reopen') : t('availabilityPage.block')}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelSlot(slot)}
                              className="rounded-xl border border-danger/40 px-3 py-1 text-xs font-semibold text-danger hover:bg-danger-soft"
                            >
                              {t('availabilityPage.cancel')}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default OperatorAvailability
