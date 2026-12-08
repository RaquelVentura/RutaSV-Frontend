import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import AdminCard from '../../components/admin/AdminCard.jsx'
import Pill from '../../components/ui/Pill.jsx'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/forms/FormField.jsx'
import LinkButton from '../../components/ui/LinkButton.jsx'
import SelectField from '../../components/forms/SelectField.jsx'
import api from '../../config/axios'
import { roleDescriptions } from '../../data/admin.js'
import { extractBackendErrorMessage } from '../../lib/operatorRequests.js'
import i18n from '../../i18n/index.js'

const roleTones = { VISITANTE: 'neutral', OPERADOR: 'success', ADMIN: 'info' }

// El backend crea siempre cuentas con rol Visitante (POST /api/auth/register).
// Operador y Admin requieren un endpoint de administración que aún no existe.

function getPasswordError(password) {
  if (password.length < 8) return i18n.t('createUser.pwLength')
  if (!/[A-Z]/.test(password)) return i18n.t('createUser.pwUpper')
  if (!/[a-z]/.test(password)) return i18n.t('createUser.pwLower')
  if (!/[0-9]/.test(password)) return i18n.t('createUser.pwNumber')
  return ''
}

function CreateUser() {
  const { t } = useTranslation()
  const roleOptions = [t('roles.VISITANTE')]
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const firstName = form.elements.firstName.value.trim()
    const lastName = form.elements.lastName.value.trim()
    const email = form.elements.email.value.trim()
    const password = form.elements.password.value

    const passwordError = getPasswordError(password)
    if (passwordError) {
      setError(passwordError)
      return
    }

    setError('')
    setIsLoading(true)

    try {
      // Se usa el mismo endpoint que el registro público. La respuesta trae el token de
      // la cuenta nueva: no se guarda, para no reemplazar la sesión del administrador.
      await api.post('/auth/register', { email, password, firstName, lastName })

      const name = `${firstName} ${lastName}`.trim()
      navigate('/admin/usuarios', {
        state: {
          notice: t('createUser.created', { name, email }),
        },
      })
    } catch (err) {
      // Con un error del servidor la cuenta puede haberse guardado igual (por ejemplo, si
      // falló el envío del correo de verificación): se avisa en lugar de dejarlo en duda.
      setError(
        err?.response?.status >= 500
          ? t('createUser.serverError')
          : extractBackendErrorMessage(err, t('createUser.createError')),
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Link to="/admin/usuarios" className="text-xs font-semibold text-brand">
        {t('createUser.back')}
      </Link>

      <header>
        <h1 className="text-3xl font-extrabold text-ink">{t('createUser.title')}</h1>
        <p className="mt-2 text-sm text-muted">
          {t('createUser.intro')}
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <AdminCard>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="user-first-name" name="firstName" label={t('createUser.firstName')} placeholder="Josue" maxLength={80} required />
              <FormField id="user-last-name" name="lastName" label={t('createUser.lastName')} placeholder="Antonio" maxLength={80} required />
            </div>
            <FormField
              id="user-email"
              name="email"
              type="email"
              label={t('common.email')}
              placeholder={t('createUser.emailPlaceholder')}
              maxLength={150}
              required
            />
            <div>
              <SelectField id="user-role" name="role" label={t('usersList.role')} options={roleOptions} disabled />
              <p className="mt-1.5 text-xs text-muted">
                {t('createUser.visitorOnly')}
              </p>
            </div>
            <FormField
              id="user-password"
              name="password"
              type="text"
              label={t('createUser.tempPassword')}
              placeholder={t('createUser.passwordPlaceholder')}
              hint={t('createUser.passwordRules')}
              autoComplete="off"
              maxLength={100}
              required
            />
            <p className="text-xs text-muted">
              {t('createUser.verifyNote')}
            </p>

            {error && <FloatingNotice key={error}>{error}</FloatingNotice>}

            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-[1fr_2fr]">
              <LinkButton to="/admin/usuarios" variant="outline">
                {t('common.cancel')}
              </LinkButton>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? t('createUser.creating') : t('createUser.title')}
              </Button>
            </div>
          </form>
        </AdminCard>

        <AdminCard title={t('createUser.rolesTitle')} className="self-start">
          <ul className="space-y-3">
            {roleDescriptions.map((item) => (
              <li key={item.role}>
                <Pill tone={roleTones[item.role]}>{t(`roles.${item.role}`)}</Pill>
                <p className="mt-1 text-xs text-muted">{item.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-pending">
            {t('createUser.rolesNote')}
          </p>
        </AdminCard>
      </div>
    </div>
  )
}

export default CreateUser
