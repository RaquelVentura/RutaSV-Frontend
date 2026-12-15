import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import PageMessage from '../../components/ui/PageMessage.jsx'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { createWebReservation } from '../../lib/bookingApi.js'
import { extractApiError } from '../../lib/catalogApi.js'
import { resolveMediaUrl } from '../../lib/resolveMediaUrl.js'
import { formatCurrency, formatDateReadable, formatTime } from '../../lib/formatters.js'
import { loadOverlappingReservations } from '../../lib/bookingConflicts.js'
import { notify } from '../../lib/notify.js'

const inputClass =
  'w-full rounded-xl border bg-white px-3.5 py-3.5 text-sm text-ink outline-none placeholder:text-muted focus:border-brand'
const cardInputClass =
  'w-full rounded-[10px] border bg-white px-3.5 py-3 text-sm text-ink outline-none placeholder:text-muted focus:border-brand'

const steps = [
  { id: 1, labelKey: 'booking.step1', state: 'done' },
  { id: 2, labelKey: 'booking.step2', state: 'current' },
  { id: 3, labelKey: 'booking.step3', state: 'pending' },
]

// Métodos que acepta la API (pago simulado). Título y descripción salen de booking.pay.<id>.
const paymentOptions = [
  { id: 'PAYPAL_DEMO', brands: ['PayPal'] },
  { id: 'TARJETA_DEMO', brands: ['VISA', 'Mastercard'] },
  { id: 'APPLE_PAY_DEMO', brands: ['Apple Pay'] },
  { id: 'GOOGLE_PAY_DEMO', brands: ['Google Pay'] },
  { id: 'TRANSFERENCIA_DEMO', brandKeys: ['booking.transferBrand'] },
]

const onlyDigits = (value) => value.replace(/\D/g, '')
const formatCardNumber = (value) => onlyDigits(value).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')
const formatExpiry = (value) => {
  const digits = onlyDigits(value).slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

function Field({ id, label, error, hint, small = false, children }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={`${small ? 'text-[13px]' : 'text-sm'} font-semibold text-ink`}>
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

function StepIndicator() {
  const { t } = useTranslation()
  return (
    <ol className="flex items-center gap-3 sm:gap-4" aria-label={t('booking.steps')}>
      {steps.map((step, index) => (
        <li key={step.id} className={`flex items-center gap-3 sm:gap-4 ${index > 0 ? 'flex-1' : ''}`}>
          {index > 0 && (
            <span className={`h-0.5 flex-1 ${steps[index - 1].state === 'done' ? 'bg-brand' : 'bg-mist'}`} />
          )}
          <span className="flex items-center gap-2.5" aria-current={step.state === 'current' ? 'step' : undefined}>
            <span
              className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                step.state === 'done'
                  ? 'bg-brand text-white'
                  : step.state === 'current'
                    ? 'bg-accent text-ink ring-4 ring-accent/30'
                    : 'bg-mist text-muted'
              }`}
            >
              {step.state === 'done' ? '✓' : step.id}
            </span>
            <span
              className={`whitespace-nowrap text-sm ${
                step.state === 'current' ? 'inline font-semibold text-ink' : 'hidden sm:inline'
              } ${step.state === 'done' ? 'font-semibold text-ink' : ''} ${step.state === 'pending' ? 'font-medium text-muted' : ''}`}
            >
              {t(step.labelKey)}
            </span>
          </span>
        </li>
      ))}
    </ol>
  )
}

function Reservation() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const bookingState = location.state || {}
  const experience = bookingState.experience || null
  const availability = bookingState.availability || null
  const peopleCount = Number(bookingState.peopleCount ?? 1)

  const initialName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.name || ''
  const [contact, setContact] = useState({
    name: initialName,
    email: user?.email || '',
    phone: '',
    message: '',
  })
  const [method, setMethod] = useState('')
  const [card, setCard] = useState({ number: '', holder: initialName, expiry: '', cvv: '' })
  const [accepted, setAccepted] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  // Reservas propias que se cruzan con este horario: se avisa, pero se permite seguir
  // (alguien puede pagar cupos para su familia aunque no vaya).
  const [conflicts, setConflicts] = useState([])
  const [errorBanner, setErrorBanner] = useState('')
  const [needsVerification, setNeedsVerification] = useState(false)

  if (!experience || !availability) {
    return (
      <PageMessage
        title={t('booking.selectFirst')}
        description={t('booking.selectFirstText')}
        action={{ to: '/experiencias', label: t('booking.explore') }}
      />
    )
  }

  const unitPrice = Number(availability.effectivePrice ?? experience.price ?? 0)
  const totalAmount = unitPrice * peopleCount
  const currency = experience.currency

  const updateContact = (field) => (event) => setContact((prev) => ({ ...prev, [field]: event.target.value }))
  const updateCard = (field, format) => (event) =>
    setCard((prev) => ({ ...prev, [field]: format ? format(event.target.value) : event.target.value }))

  function validate() {
    const next = {}
    if (!contact.name.trim()) next.name = t('booking.errName')
    if (!/^\S+@\S+\.\S+$/.test(contact.email)) next.email = t('booking.errEmail')
    if (contact.phone.trim() && onlyDigits(contact.phone).length < 8) {
      next.phone = t('booking.errPhone')
    }
    if (!method) next.method = t('booking.errMethod')
    if (method === 'TARJETA_DEMO') {
      if (onlyDigits(card.number).length < 12) next.number = t('booking.errNumber')
      if (!card.holder.trim()) next.holder = t('booking.errHolder')
      if (!/^\d{2}\/\d{2}$/.test(card.expiry.trim())) next.expiry = t('booking.errExpiry')
      if (!/^\d{3,4}$/.test(card.cvv.trim())) next.cvv = t('booking.errCvv')
    }
    if (!accepted) next.accepted = t('booking.errAccept')
    return next
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorBanner('')
    setNeedsVerification(false)

    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) {
      const firstId = Object.keys(found)[0]
      document
        .getElementById(firstId === 'accepted' ? 'accepted' : firstId === 'method' ? 'payment-options' : `field-${firstId}`)
        ?.focus()
      return
    }

    setSubmitting(true)
    const overlapping = await loadOverlappingReservations(availability)
    if (overlapping.length > 0) {
      setSubmitting(false)
      setConflicts(overlapping)
      return
    }
    await submitReservation()
  }

  function cancelConflicts() {
    setConflicts([])
  }

  async function continueDespiteConflicts() {
    setConflicts([])
    setSubmitting(true)
    await submitReservation()
  }

  async function submitReservation() {
    try {
      const created = await createWebReservation({
        experienceId: experience.id,
        availabilityId: availability.id,
        peopleCount,
        contactName: contact.name.trim(),
        contactEmail: contact.email.trim(),
        contactPhone: contact.phone.trim() || null,
        specialNotes: contact.message.trim() || null,
        paymentMethod: method,
      })

      notify.success(t('booking.created', { code: created.reservationCode }))
      navigate(`/turista/reservar/confirmacion?id=${created.id}`, {
        replace: true,
        state: { reservation: created },
      })
    } catch (error) {
      const parsed = extractApiError(error, t('booking.createError'))
      if (parsed.code === 'EMAIL_NO_VERIFICADO' || parsed.status === 403) {
        setNeedsVerification(true)
      }
      setErrorBanner(parsed.message)
    } finally {
      setSubmitting(false)
    }
  }

  const borderFor = (key) => (errors[key] ? 'border-danger' : 'border-mist')

  const coverUrl =
    resolveMediaUrl(experience.images?.[0]?.url || experience.coverImageUrl) ||
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=70'

  return (
    <div className="w-full space-y-6 px-6 py-8">
      <Link to={`/experiencias/${experience.slug}`} className="text-sm text-brand hover:underline">
        {t('booking.back')}
      </Link>

      <StepIndicator />

      <header className="space-y-3">
        <p className="text-xs font-bold uppercase text-brand">{t('booking.eyebrow')}</p>
        <h1 className="text-[26px] font-bold leading-tight text-ink sm:text-3xl">{t('booking.title')}</h1>
        <p className="text-base text-muted">
          {t('booking.intro')}
        </p>
      </header>

      {errorBanner && (
        <FloatingNotice key={errorBanner} tone="error">
          <p className="font-semibold">{errorBanner}</p>
          {needsVerification && (
            <Link to="/verify-email" className="mt-2 inline-block font-bold underline">
              {t('booking.verifyEmail')}
            </Link>
          )}
        </FloatingNotice>
      )}

      <form noValidate onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)]">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-4 rounded-xl border border-mist bg-surface p-5">
            <h2 className="text-2xl font-bold leading-tight text-ink">{t('booking.contact')}</h2>
            <p className="text-[13px] text-muted">{t('booking.contactHelp')}</p>
            <Field id="field-name" label={t('booking.fullName')} error={errors.name}>
              <input id="field-name" autoComplete="name" value={contact.name} onChange={updateContact('name')} placeholder={t('booking.fullNamePlaceholder')} aria-invalid={Boolean(errors.name)} className={`${inputClass} ${borderFor('name')}`} />
            </Field>
            <Field id="field-email" label={t('common.email')} error={errors.email} hint={t('booking.emailHint')}>
              <input id="field-email" type="email" autoComplete="email" value={contact.email} onChange={updateContact('email')} placeholder={t('booking.emailPlaceholder')} aria-invalid={Boolean(errors.email)} className={`${inputClass} ${borderFor('email')}`} />
            </Field>
            <Field id="field-phone" label={t('booking.phone')} error={errors.phone}>
              <input id="field-phone" type="tel" autoComplete="tel" value={contact.phone} onChange={updateContact('phone')} placeholder="+503 7000 0000" aria-invalid={Boolean(errors.phone)} className={`${inputClass} ${borderFor('phone')}`} />
            </Field>
            <Field id="field-message" label={t('booking.message')}>
              <textarea id="field-message" rows={4} value={contact.message} onChange={updateContact('message')} placeholder={t('booking.messagePlaceholder')} className={`${inputClass} min-h-[112px] resize-y border-mist`} />
            </Field>
          </section>

          <fieldset className="flex flex-col gap-3.5 rounded-xl border border-mist bg-surface p-5">
            <legend className="sr-only">{t('booking.method')}</legend>
            <h2 className="text-[22px] font-extrabold text-ink">{t('booking.method')}</h2>
            <p className="text-[13px] text-muted">
              {t('booking.methodHelpBefore')} <strong>PAGADO_DEMO</strong> {t('booking.methodHelpAfter')}
            </p>

            {errors.method && (
              <p id="payment-options" tabIndex={-1} role="alert" className="text-xs font-medium text-danger">
                {errors.method}
              </p>
            )}

            {paymentOptions.map((option) => {
              const selected = method === option.id
              return (
                <div
                  key={option.id}
                  className={`overflow-hidden rounded-[14px] ${selected ? 'border-2 border-brand bg-info-soft' : 'border border-mist bg-surface'}`}
                >
                  <label className="flex cursor-pointer items-center gap-3.5 px-[18px] py-4">
                    <input type="radio" name="metodo-pago" value={option.id} checked={selected} onChange={() => setMethod(option.id)} className="peer sr-only" />
                    <span
                      aria-hidden="true"
                      className={`flex size-5 shrink-0 items-center justify-center rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-brand ${selected ? 'bg-brand' : 'border-[1.5px] border-mist bg-white'}`}
                    >
                      {selected && <span className="size-2 rounded-full bg-white" />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-[15px] font-bold text-ink">{t(`booking.pay.${option.id}.title`)}</span>
                      <span className="text-[13px] text-muted">{t(`booking.pay.${option.id}.description`)}</span>
                    </span>
                    <span className="hidden gap-2 sm:flex">
                      {(option.brands ?? option.brandKeys.map((key) => t(key))).map((brand) => (
                        <span key={brand} className="whitespace-nowrap rounded-full border border-mist bg-white px-2.5 py-1 text-[11px] font-semibold text-muted">
                          {brand}
                        </span>
                      ))}
                    </span>
                  </label>

                  {option.id === 'TARJETA_DEMO' && selected && (
                    <div className="px-[18px] pb-[18px]">
                      <div className="flex flex-col gap-3.5 rounded-xl border border-mist bg-white p-4">
                        <Field small id="field-number" label={t('booking.cardNumber')} error={errors.number}>
                          <input id="field-number" inputMode="numeric" autoComplete="cc-number" value={card.number} onChange={updateCard('number', formatCardNumber)} placeholder="4242 4242 4242 4242" className={`${cardInputClass} ${borderFor('number')}`} />
                        </Field>
                        <Field small id="field-holder" label={t('booking.holder')} error={errors.holder}>
                          <input id="field-holder" autoComplete="cc-name" value={card.holder} onChange={updateCard('holder')} placeholder="ANA LÓPEZ" className={`${cardInputClass} uppercase ${borderFor('holder')}`} />
                        </Field>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Field small id="field-expiry" label={t('booking.expiry')} error={errors.expiry}>
                            <input id="field-expiry" inputMode="numeric" autoComplete="cc-exp" value={card.expiry} onChange={updateCard('expiry', formatExpiry)} placeholder="12/28" className={`${cardInputClass} ${borderFor('expiry')}`} />
                          </Field>
                          <Field small id="field-cvv" label={t('booking.cvv')} error={errors.cvv}>
                            <input id="field-cvv" inputMode="numeric" autoComplete="cc-csc" maxLength={4} value={card.cvv} onChange={updateCard('cvv', (v) => onlyDigits(v).slice(0, 4))} placeholder="123" className={`${cardInputClass} ${borderFor('cvv')}`} />
                          </Field>
                        </div>
                      </div>
                    </div>
                  )}

                  {option.id !== 'TARJETA_DEMO' && selected && (
                    <p className="px-[18px] pb-[18px] text-xs text-muted">
                      {t('booking.simulated', { method: t(`booking.pay.${option.id}.title`) })}
                    </p>
                  )}
                </div>
              )
            })}
          </fieldset>
        </div>

        <aside className="flex flex-col gap-4 rounded-xl border border-mist bg-surface p-5 lg:sticky lg:top-6">
          <img src={coverUrl} alt="" className="h-[210px] w-full rounded-xl object-cover" />
          <div>
            <p className="text-xs font-semibold uppercase text-brand">{t('booking.summary')}</p>
            <h2 className="mt-1 text-[23px] font-bold leading-tight text-ink">{experience.title}</h2>
            <p className="mt-1 text-[13px] text-muted">
              {experience.municipalityName}, {experience.departmentName}
            </p>
          </div>
          <hr className="border-mist" />
          <div className="flex flex-col gap-1.5 text-sm text-ink">
            <p className="font-semibold">{t('booking.plan')}</p>
            <p>{formatDateReadable(availability.date)}</p>
            <p>
              {availability.startTime}
              {availability.endTime ? ` – ${availability.endTime}` : ''} ·{' '}
              {t('common.people', { count: peopleCount })}
            </p>
          </div>
          <hr className="border-mist" />
          <dl className="flex flex-col gap-3 text-sm text-ink">
            <div className="flex justify-between gap-4">
              <dt>
                {formatCurrency(unitPrice, currency)} × {t('common.people', { count: peopleCount })}
              </dt>
              <dd>{formatCurrency(totalAmount, currency)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>{t('booking.serviceFee')}</dt>
              <dd>{formatCurrency(0, currency)}</dd>
            </div>
            <hr className="border-mist" />
            <div className="flex justify-between gap-4 text-xl font-bold">
              <dt>{t('booking.total')}</dt>
              <dd>{formatCurrency(totalAmount, currency)} USD</dd>
            </div>
          </dl>

          <div className="flex flex-col gap-3 border-t border-mist pt-4">
            <h3 className="text-base font-bold text-ink">{t('booking.peace')}</h3>
            <div className="rounded-xl bg-info-soft p-3.5 text-xs leading-relaxed text-ink">
              <strong>{t('booking.rules')}</strong>
              <ul className="mt-1 list-disc pl-4 text-muted">
                <li>{t('booking.rule1')}</li>
                <li>{t('booking.rule2')}</li>
                <li>{t('booking.rule3')}</li>
              </ul>
            </div>
            <label className="flex items-start gap-2 text-sm text-ink">
              <input id="accepted" type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-1 size-4 accent-brand" />
              <span>{t('booking.accept')}</span>
            </label>
            {errors.accepted && (
              <p role="alert" className="text-xs font-medium text-danger">
                {errors.accepted}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[50px] w-full rounded-xl bg-brand px-3 py-2.5 text-[15px] font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
            >
              {submitting
                ? t('booking.processing')
                : t('booking.payConfirm', { amount: formatCurrency(totalAmount, currency) })}
            </button>
          </div>
        </aside>
      </form>

      {conflicts.length > 0 && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="overlap-title"
            aria-describedby="overlap-text"
            className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl"
          >
            <h2 id="overlap-title" className="text-lg font-bold text-ink">
              {t('booking.overlap.title')}
            </h2>
            <p id="overlap-text" className="mt-2 text-sm text-muted">
              {t('booking.overlap.text', { count: conflicts.length })}
            </p>
            <ul className="mt-4 space-y-2">
              {conflicts.map((reservation) => (
                <li key={reservation.id} className="rounded-xl border border-mist bg-canvas px-3.5 py-2.5 text-sm">
                  <span className="block font-semibold text-ink">{reservation.experienceTitle}</span>
                  <span className="text-xs text-muted">
                    {formatDateReadable(reservation.activityDate)} · {formatTime(reservation.startTime)}
                    {reservation.endTime ? ` – ${formatTime(reservation.endTime)}` : ''} ·{' '}
                    {t('booking.overlap.people', { count: reservation.peopleCount })}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                autoFocus
                onClick={cancelConflicts}
                className="rounded-xl border border-mist px-4 py-2.5 text-sm font-semibold text-ink hover:bg-canvas"
              >
                {t('booking.overlap.cancel')}
              </button>
              <button
                type="button"
                onClick={continueDespiteConflicts}
                className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
              >
                {t('booking.overlap.continue')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Reservation
