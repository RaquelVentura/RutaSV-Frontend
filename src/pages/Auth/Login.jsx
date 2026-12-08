import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import FloatingNotice from '../../components/feedback/FloatingNotice.jsx'
import GoogleSignIn from '../../components/auth/GoogleSignIn.jsx';
import api from '../../config/axios';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRoleHome } from '../../lib/roles.js';

export default function Login() {
  const { t } = useTranslation();
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const requestedTarget = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : null;

  // Sin una ruta pedida, cada rol entra primero a su panel.
  function getRedirectTarget(loggedUser) {
    return requestedTarget ?? getRoleHome(loggedUser?.role);
  }

  function getFieldError(input) {
    if (input.validity.valueMissing) {
      return input.name === 'email'
        ? t('auth.login.emailRequired')
        : t('auth.login.passwordRequired');
    }

    if (input.name === 'email' && input.validity.typeMismatch) {
      return t('auth.login.emailInvalid');
    }

    return '';
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const emailError = getFieldError(form.elements.email);
    const passwordError = getFieldError(form.elements.password);
    const nextErrors = { email: emailError, password: passwordError };

    setErrors(nextErrors);

    if (emailError || passwordError) {
      setNotice('');
      form.elements[emailError ? 'email' : 'password'].focus();
      return;
    }

    try {
      const response = await api.post('/auth/login', {
        email: form.elements.email.value,
        password: form.elements.password.value,
      });

      const loginData = response.data;

      const loggedUser = login(loginData.token);

      navigate(getRedirectTarget(loggedUser), { replace: true });
    } catch (error) {
      console.error('Login failed:', error);
      setNotice(t('auth.login.failed'));
    }
  }

  async function handleGoogleSuccess(credentialResponse) {
    const { credential } = credentialResponse || {};

    if (!credential) {
      setNotice(t('common.googleCredential'));
      return;
    }

    try {
      setNotice('');
      const response = await api.post('/auth/google', {
        idToken: credential,
      });

      const token =
        typeof response.data === 'string'
          ? response.data
          : response.data?.token;

      const loggedUser = login(token);
      navigate(getRedirectTarget(loggedUser), { replace: true });
    } catch (error) {
      console.error('Google login failed:', error);
      const backendMessage =
        typeof error?.response?.data === 'string'
          ? error.response.data
          : error?.response?.data?.message || error?.response?.data?.error;

      setNotice(
        backendMessage ||
          t('auth.login.googleFailed'),
      );
    }
  }

  function handleGoogleError() {
    setNotice(t('auth.login.googleError'));
  }

  function handleChange(event) {
    const input = event.target;

    if (errors[input.name]) {
      setErrors((currentErrors) => ({
        ...currentErrors,
        [input.name]: getFieldError(input),
      }));
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Bienvenida */}
      <div className="mb-8">
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
          {t('auth.eyebrow')}
        </span>
        <h1 className="mt-2 text-3xl font-extrabold text-ink">{t('auth.login.title')}</h1>
        <p className="mt-2 text-sm text-muted">{t('auth.login.text')}</p>
      </div>

      {notice && (
        <FloatingNotice key={notice} tone="error">
          {notice}
        </FloatingNotice>
      )}

      {/* Formulario: campos arriba y acciones ancladas abajo */}
      <form className="flex flex-1 flex-col justify-between gap-8" noValidate onSubmit={handleSubmit}>
        <div className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-ink">
              {t('common.email')}
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="ana.lopez@correo.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              onChange={handleChange}
              className={`w-full rounded-xl border bg-surface px-4 py-3 text-sm transition focus:outline-none focus:ring-2 focus:ring-brand ${
                errors.email ? 'border-red-500' : 'border-mist'
              }`}
            />
            {errors.email && (
              <p id="login-email-error" className="mt-1 text-xs text-red-600" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-ink">
              {t('common.password')}
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••••••"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
              onChange={handleChange}
              className={`w-full rounded-xl border bg-surface px-4 py-3 text-sm transition focus:outline-none focus:ring-2 focus:ring-brand ${
                errors.password ? 'border-red-500' : 'border-mist'
              }`}
            />
            {errors.password && (
              <p id="login-password-error" className="mt-1 text-xs text-red-600" role="alert">
                {errors.password}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-1 text-xs">
            <label className="flex cursor-pointer items-center text-muted">
              <input type="checkbox" className="mr-2 h-4 w-4 rounded border-mist text-brand focus:ring-brand" />
              {t('auth.login.remember')}
            </label>
            <Link to="#" className="font-medium text-brand hover:underline">
              {t('auth.login.forgot')}
            </Link>
          </div>
        </div>

        <div className="space-y-4">
          <button
            type="submit"
            className="w-full rounded-xl bg-brand py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark"
          >
            {t('auth.login.submit')}
          </button>

          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-mist" />
            <span className="bg-surface px-3 text-xs uppercase text-muted">{t('common.or')}</span>
            <div className="w-full border-t border-mist" />
          </div>

          <div className="flex justify-center">
            <GoogleSignIn onSuccess={handleGoogleSuccess} onError={handleGoogleError} />
          </div>

          <p className="pt-1 text-center text-xs text-muted">
            {t('auth.login.noAccount')}{' '}
            <Link to="/registro" className="font-semibold text-brand hover:underline">
              {t('auth.login.createAccount')}
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
