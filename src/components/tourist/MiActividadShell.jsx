import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getDisplayName } from '../../lib/userMenu.js';
import Container from '../ui/Container.jsx';

// Pestañas subrayadas (sin forma de chip): la activa lleva una línea turquesa.
const tabClass = ({ isActive }) =>
  `-mb-px border-b-2 px-1 pb-3 text-sm transition-colors ${
    isActive ? 'border-brand font-bold text-brand' : 'border-transparent font-semibold text-muted hover:text-ink'
  }`;

export default function MiActividadShell({ children }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const userName = user?.firstName || getDisplayName(user).split(' ')[0];

  return (
    <Container className="flex flex-col gap-7 py-10">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-bold uppercase tracking-wide text-brand">{t('activity.eyebrow', { name: userName })}</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{t('activity.title')}</h1>
        <p className="text-base leading-relaxed text-muted">
          {t('activity.intro')}
        </p>
      </header>

      <nav aria-label={t('activity.sections')} className="flex gap-6 border-b border-mist">
        <NavLink to="/turista/mi-actividad/reservas" className={tabClass}>
          {t('activity.bookings')}
        </NavLink>
        <NavLink to="/turista/mi-actividad/favoritos" className={tabClass}>
          {t('activity.favorites')}
        </NavLink>
      </nav>

      {children}
    </Container>
  );
}
