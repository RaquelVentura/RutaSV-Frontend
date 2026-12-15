import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router-dom'
import Pill from '../../components/ui/Pill.jsx'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/forms/FormField.jsx'
import LinkButton from '../../components/ui/LinkButton.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { notify } from '../../lib/notify.js'
import { Roles } from '../../lib/roles.js'
import i18n from '../../i18n/index.js'

const accountLinks = [
  { to: '/perfil', labelKey: 'profile.myProfile', end: true },
  // Reservas y favoritos son solo de los visitantes.
  { to: '/turista/mi-actividad/reservas', labelKey: 'profile.myBookings', visitorOnly: true },
  { to: '/turista/mi-actividad/favoritos', labelKey: 'profile.favorites', visitorOnly: true },
]

const roleTones = {
  [Roles.VISITANTE]: 'neutral',
  [Roles.OPERADOR]: 'success',
  [Roles.ADMIN]: 'info',
}

function getInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function getInitialValues(user) {
  const firstName = user?.firstName ?? ''
  return {
    firstName,
    lastName: user?.lastName ?? '',
    publicName: user?.publicName ?? firstName,
  }
}

function validate(values) {
  const errors = {}
  if (!values.firstName.trim()) errors.firstName = i18n.t('profile.errFirstName')
  if (!values.lastName.trim()) errors.lastName = i18n.t('profile.errLastName')
  if (!values.publicName.trim()) errors.publicName = i18n.t('profile.errPublicName')
  return errors
}

const navItemClass = ({ isActive }) =>
  `block rounded-xl px-3 py-2.5 text-sm transition-colors ${
    isActive
      ? 'bg-info-soft font-semibold text-brand'
      : 'font-medium text-ink hover:bg-canvas hover:text-brand'
  }`

function Profile() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const [saved, setSaved] = useState(() => getInitialValues(user))
  const [values, setValues] = useState(saved)
  const [errors, setErrors] = useState({})

  const displayName = [saved.firstName, saved.lastName].filter(Boolean).join(' ') || user?.name || ''
  const isDirty = Object.keys(values).some((key) => values[key] !== saved[key])
  const isVisitor = !user?.role || user.role === Roles.VISITANTE

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const trimmed = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      publicName: values.publicName.trim(),
    }
    setSaved(trimmed)
    setValues(trimmed)
    notify.success(t('profile.saved'))
  }

  function handleCancel() {
    setValues(saved)
    setErrors({})
  }

  return (
    <div className="w-full space-y-6 px-6 pt-6">
      <header>
        <p className="text-xs text-muted">{t('profile.breadcrumb')}</p>
        <p className="mt-2 text-xs font-bold uppercase tracking-wide text-brand">
          {t('profile.eyebrow')}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{t('profile.myProfile')}</h1>
        <p className="mt-2 text-base text-muted">
          {t('profile.intro')}
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="rounded-[18px] border border-mist bg-surface p-5 lg:sticky lg:top-6">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <span
              aria-hidden="true"
              className="flex size-24 items-center justify-center rounded-full bg-info-soft text-3xl font-bold text-brand"
            >
              {getInitials(displayName)}
            </span>
            <p className="mt-2 text-lg font-bold text-ink">{displayName}</p>
            <p className="break-all text-sm text-muted">{user?.email}</p>
            <Pill tone={roleTones[user?.role] ?? 'neutral'}>
              {t(`roles.${user?.role ?? Roles.VISITANTE}`, { defaultValue: user?.role })}
            </Pill>
          </div>

          <nav aria-label={t('profile.account')} className="mt-5 border-t border-mist pt-4">
            <ul className="space-y-1">
              {accountLinks.filter((link) => isVisitor || !link.visitorOnly).map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to} end={link.end} className={navItemClass}>
                    {t(link.labelKey)}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-mist pt-4">
              <button
                type="button"
                onClick={logout}
                className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-danger hover:bg-danger-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
              >
                {t('profile.logout')}
              </button>
            </div>
          </nav>
        </aside>

        <div className="space-y-5">
          <section className="rounded-2xl border border-mist bg-surface p-7">
            <h2 className="text-xl font-bold text-ink">{t('profile.personal')}</h2>
            <p className="mt-1 text-sm text-muted">
              {t('profile.personalHelp')}
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <FormField
                    id="profile-first-name"
                    name="firstName"
                    label={t('profile.firstName')}
                    autoComplete="given-name"
                    value={values.firstName}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.firstName)}
                  />
                  {errors.firstName && (
                    <p role="alert" className="mt-1.5 text-xs font-semibold text-danger">
                      {errors.firstName}
                    </p>
                  )}
                </div>
                <div>
                  <FormField
                    id="profile-last-name"
                    name="lastName"
                    label={t('profile.lastName')}
                    autoComplete="family-name"
                    value={values.lastName}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.lastName)}
                  />
                  {errors.lastName && (
                    <p role="alert" className="mt-1.5 text-xs font-semibold text-danger">
                      {errors.lastName}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <FormField
                  id="profile-public-name"
                  name="publicName"
                  label={t('profile.publicName')}
                  hint={t('profile.publicHint')}
                  value={values.publicName}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.publicName)}
                />
                {errors.publicName && (
                  <p role="alert" className="mt-1.5 text-xs font-semibold text-danger">
                    {errors.publicName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="mb-1.5 block text-sm font-semibold text-ink"
                >
                  {t('common.email')}
                </label>
                <div className="flex items-center gap-3 rounded-xl border border-mist bg-canvas px-4 py-3">
                  <input
                    id="profile-email"
                    type="email"
                    readOnly
                    value={user?.email ?? ''}
                    className="min-w-0 flex-1 bg-transparent text-muted focus:outline-none"
                  />
                  {user?.emailVerified ? (
                    <Pill tone="success">{t('profile.verified')}</Pill>
                  ) : (
                    <Link to="/verify-email" className="shrink-0">
                      <Pill tone="pending">{t('profile.verify')}</Pill>
                    </Link>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-muted">
                  {t('profile.emailHelp')}
                </p>
              </div>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <Button variant="outline" onClick={handleCancel} disabled={!isDirty}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={!isDirty} className="disabled:opacity-50">
                  {t('profile.saveChanges')}
                </Button>
              </div>
            </form>
          </section>

          {isVisitor && (
            <section className="flex flex-wrap items-center gap-5 rounded-2xl border border-mist bg-info-soft p-6">
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-ink">
                  {t('profile.businessTitle')}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {t('profile.businessText')}
                </p>
              </div>
              <LinkButton to="/operador/solicitud">{t('profile.apply')}</LinkButton>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

export default Profile
