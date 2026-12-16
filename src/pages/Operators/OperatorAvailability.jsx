import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { currentLocale } from '../../i18n/index.js'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import LoadingIndicator from '../../components/feedback/LoadingIndicator.jsx'
import Pill from '../../components/ui/Pill.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import SlotPickerCalendar from '../../components/operator/SlotPickerCalendar.jsx'
import { cancelAvailability, createAvailability, getMyAvailabilities, updateAvailability } from '../../lib/bookingApi.js'
import { extractApiError, getMyExperiences } from '../../lib/catalogApi.js'
import { toIsoDate } from '../../lib/availability.js'
import { availabilityStatusMeta, capitalize, formatCurrency, formatTime } from '../../lib/formatters.js'
import { maxSessionsPerBatch, planSessions } from '../../lib/slotPlanning.js'
import { notify } from '../../lib/notify.js'

// Cupo de cada sesión: el máximo de personas de la experiencia, o el máximo que acepta el
// servidor (500) si la experiencia no limita el cupo.
const unlimitedCapacity = 500
function experienceSpots(experience) {
  if (experience?.hasLimitedCapacity && Number(experience.maxPeople) > 0) return Number(experience.maxPeople)
  return unlimitedCapacity
}

const listTabs = ['upcoming', 'past', 'cancelled']
const timeInput =
  'w-full rounded-xl border border-mist bg-surface px-3 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20'
const smallButton =
  'rounded-lg border border-mist px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand'

function OperatorAvailability() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const today = toIsoDate(new Date())

  const [experiences, setExperiences] = useState([])
  const [selectedExpId, setSelectedExpId] = useState(searchParams.get('experiencia') || '')
  const [availabilities, setAvailabilities] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorBanner, setErrorBanner] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // Días elegidos en el calendario y horario de las sesiones nuevas.
  const [selectedDates, setSelectedDates] = useState([])
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('12:00')
  const [repeatWeekly, setRepeatWeekly] = useState(false)
  const [repeatUntil, setRepeatUntil] = useState('')
  const [creating, setCreating] = useState(false)
  const [tab, setTab] = useState('upcoming')

  const selectedExperience = experiences.find((item) => item.id === selectedExpId)
  const experienceCapacity = experienceSpots(selectedExperience)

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
        if (!selectedExpId && expItems[0]?.id) setSelectedExpId(expItems[0].id)
      } catch (error) {
        if (!cancelled) setErrorBanner(extractApiError(error, t('availabilityPage.loadError')).message)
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

  function reload() {
    setReloadKey((key) => key + 1)
  }

  function changeExperience(id) {
    setSelectedExpId(id)
    setSelectedDates([])
  }

  function toggleDate(iso) {
    setSelectedDates((prev) => (prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso].sort()))
  }

  function clearSelection() {
    setSelectedDates([])
    setRepeatWeekly(false)
    setRepeatUntil('')
  }

  const plan = planSessions({
    selectedDates,
    repeatUntil: repeatWeekly ? repeatUntil : '',
    startTime,
    existing: availabilities.filter((slot) => slot.experienceId === selectedExpId),
  })
  const tooMany = plan.toCreate.length > maxSessionsPerBatch
  const dayFormatter = new Intl.DateTimeFormat(currentLocale(), { weekday: 'short', day: 'numeric', month: 'short' })
  const formatDay = (iso) => capitalize(dayFormatter.format(new Date(`${iso}T00:00:00`)))

  async function handleCreate(event) {
    event.preventDefault()
    if (!selectedExpId || plan.toCreate.length === 0 || tooMany) return
    if (endTime && endTime <= startTime) {
      notify.error(t('availabilityPage.endAfterStart'))
      return
    }
    setCreating(true)
    let created = 0
    let failed = 0
    let lastError = ''
    for (const date of plan.toCreate) {
      try {
        await createAvailability(selectedExpId, {
          date,
          startTime,
          endTime: endTime || null,
          totalCapacity: experienceCapacity,
        })
        created += 1
      } catch (error) {
        failed += 1
        lastError = extractApiError(error).message
      }
    }
    setCreating(false)
    if (created > 0) notify.success(t('availabilityPage.createdMany', { count: created }))
    if (failed > 0) notify.error(t('availabilityPage.failedMany', { count: failed, reason: lastError }))
    clearSelection()
    reload()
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
      reload()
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
      reload()
    } catch (error) {
      notify.error(extractApiError(error).message)
    }
  }

  const listed = availabilities
    .filter((slot) => {
      const date = String(slot.date).slice(0, 10)
      if (tab === 'cancelled') return slot.status === 'CANCELADA'
      if (slot.status === 'CANCELADA') return false
      return tab === 'upcoming' ? date >= today : date < today
    })
    .sort((a, b) => {
      const order = `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
      return tab === 'upcoming' ? order : -order
    })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('operatorNav.panelTitle')}
        title={t('availabilityPage.title')}
        subtitle={t('availabilityPage.subtitle')}
        action={
          <label className="block w-full sm:w-96">
            <span className="mb-1.5 block text-xs font-semibold text-ink">{t('availabilityPage.experience')}</span>
            <select
              aria-label={t('availabilityPage.filter')}
              value={selectedExpId}
              onChange={(e) => changeExperience(e.target.value)}
              className="w-full rounded-xl border border-mist bg-surface px-4 py-2.5 text-sm font-semibold text-ink"
            >
              <option value="">{t('availabilityPage.allMine')}</option>
              {experiences.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  {exp.title}
                </option>
              ))}
            </select>
          </label>
        }
      />

      {errorBanner && (
        <FloatingNotice key={errorBanner} tone="error">
          {errorBanner}
        </FloatingNotice>
      )}

      <section
        aria-label={t('availabilityPage.openSlots')}
        className="grid gap-8 rounded-2xl border border-mist bg-surface p-5 shadow-sm lg:grid-cols-[1.45fr_1fr] lg:p-7"
      >
        <SlotPickerCalendar
          sessions={availabilities}
          selectedDates={selectedDates}
          onToggle={toggleDate}
          today={today}
        />

        <form onSubmit={handleCreate} className="flex flex-col border-mist lg:border-l lg:pl-8">
          {!selectedExpId ? (
            <p className="rounded-xl bg-canvas p-4 text-sm text-muted">{t('availabilityPage.pickExperience')}</p>
          ) : selectedDates.length === 0 ? (
            <>
              <h2 className="text-xl font-bold text-ink">{t('availabilityPage.openSlots')}</h2>
              <p className="mt-1 text-sm text-muted">{t('availabilityPage.pickDays')}</p>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-ink">
                {t('availabilityPage.daysSelected', { count: selectedDates.length })}
              </h2>
              <p className="mt-1 text-sm text-muted">{selectedDates.map(formatDay).join(' · ')}</p>
            </>
          )}

          {selectedExpId && (
            <>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-ink">{t('availabilityPage.start')}</span>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className={timeInput}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-ink">{t('availabilityPage.end')}</span>
                  <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={timeInput} />
                </label>
              </div>

              {selectedExperience && (
                <p className="mt-4 rounded-xl bg-info-soft px-4 py-3 text-xs leading-5 text-brand-dark">
                  {t('availabilityPage.fromExperience', {
                    spots:
                      selectedExperience.hasLimitedCapacity && selectedExperience.maxPeople
                        ? t('common.spots', { count: experienceCapacity })
                        : t('availabilityPage.unlimitedSpots'),
                    price: formatCurrency(selectedExperience.price, selectedExperience.currency),
                  })}
                </p>
              )}

              <label className="mt-4 flex items-center gap-2.5 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={repeatWeekly}
                  onChange={(e) => setRepeatWeekly(e.target.checked)}
                  className="size-4 accent-brand"
                />
                {t('availabilityPage.repeatWeekly')}
              </label>
              {repeatWeekly && (
                <label className="mt-3 block">
                  <span className="mb-1.5 block text-xs font-semibold text-ink">{t('availabilityPage.repeatUntil')}</span>
                  <input
                    type="date"
                    min={selectedDates[0] || today}
                    value={repeatUntil}
                    onChange={(e) => setRepeatUntil(e.target.value)}
                    className={timeInput}
                  />
                </label>
              )}

              {plan.skipped.length > 0 && (
                <p className="mt-4 text-xs text-pending">
                  {t('availabilityPage.skipped', { count: plan.skipped.length, dates: plan.skipped.map(formatDay).join(' · ') })}
                </p>
              )}
              {tooMany && (
                <p role="alert" className="mt-4 text-xs font-semibold text-danger">
                  {t('availabilityPage.tooMany', { max: maxSessionsPerBatch })}
                </p>
              )}

              <div className="mt-6 lg:mt-auto lg:pt-6">
                <button
                  type="submit"
                  disabled={creating || plan.toCreate.length === 0 || tooMany}
                  className="w-full rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {creating
                    ? t('availabilityPage.saving')
                    : t('availabilityPage.createMany', { count: plan.toCreate.length })}
                </button>
                {selectedDates.length > 0 && (
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="mt-3 w-full text-center text-sm font-semibold text-brand underline-offset-2 hover:underline"
                  >
                    {t('availabilityPage.clearSelection')}
                  </button>
                )}
              </div>
            </>
          )}
        </form>
      </section>

      <section className="rounded-2xl border border-mist bg-surface p-5 lg:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">
            {t(`availabilityPage.tab.${tab}`)} <span className="font-normal text-muted">({listed.length})</span>
          </h2>
          <div role="tablist" aria-label={t('availabilityPage.show')} className="flex rounded-xl bg-canvas p-1">
            {listTabs.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === key ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                }`}
              >
                {t(`availabilityPage.tabShort.${key}`)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingIndicator label={t('availabilityPage.loading')} />
        ) : listed.length === 0 ? (
          <p className="mt-4 text-sm text-muted">{t(`availabilityPage.empty.${tab}`)}</p>
        ) : (
          <ul className="mt-4 divide-y divide-mist">
            {listed.map((slot) => {
              const status = availabilityStatusMeta[slot.status] ?? { label: slot.status, tone: 'neutral' }
              const reserved = Number(slot.reservedCapacity ?? 0)
              const total = Number(slot.totalCapacity ?? 0)
              const percent = total > 0 ? Math.min(100, Math.round((reserved / total) * 100)) : 0
              const full = total > 0 && reserved >= total
              return (
                <li
                  key={slot.id}
                  className="grid gap-3 py-3.5 text-sm sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto_auto] sm:items-center sm:gap-5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      {formatDay(String(slot.date).slice(0, 10))} · {formatTime(slot.startTime)}
                      {slot.endTime ? ` – ${formatTime(slot.endTime)}` : ''}
                    </p>
                    {!selectedExpId && <p className="truncate text-xs text-muted">{slot.experienceTitle}</p>}
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-ink">{t('availabilityPage.occupancy', { reserved, total })}</span>
                      <span className={full ? 'font-semibold text-danger' : 'text-muted'}>
                        {full ? t('availabilityPage.noSpots') : t('availabilityPage.freeSpots', { count: slot.availableSpots })}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-mist/70">
                      <div
                        className={`h-full rounded-full ${full ? 'bg-pending' : 'bg-brand'}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                  <Pill tone={status.tone} className="justify-self-start">
                    {status.label}
                  </Pill>
                  {slot.status !== 'CANCELADA' && tab !== 'past' ? (
                    <div className="flex gap-2 sm:justify-end">
                      <button
                        type="button"
                        onClick={() => handleToggleBlock(slot)}
                        className={`${smallButton} text-ink hover:border-brand`}
                      >
                        {slot.status === 'BLOQUEADA' ? t('availabilityPage.reopen') : t('availabilityPage.block')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelSlot(slot)}
                        className={`${smallButton} border-danger/40 text-danger hover:bg-danger-soft`}
                      >
                        {t('availabilityPage.cancel')}
                      </button>
                    </div>
                  ) : (
                    <span />
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

export default OperatorAvailability
