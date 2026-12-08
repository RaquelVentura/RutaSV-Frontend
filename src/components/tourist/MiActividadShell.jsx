import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getDisplayName } from '../../lib/userMenu.js';
import Container from '../ui/Container.jsx';

const tabClass = ({ isActive }) =>
  `rounded-full px-[22px] py-[9px] text-[14px] ${
    isActive ? 'bg-[#087E9A] font-semibold text-white' : 'font-medium text-[#102F3B] hover:bg-[#E9F5F7]'
  }`;

export default function MiActividadShell({ children }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const userName = user?.firstName || getDisplayName(user).split(' ')[0];

  return (
    <Container className="flex flex-col gap-7 py-10">
      <header className="flex flex-col gap-1.5">
        <p className="text-[12px] font-bold uppercase text-[#087E9A]">{t('activity.eyebrow', { name: userName })}</p>
        <h1 className="text-[30px] font-bold leading-[1.6] text-[#102F3B] sm:text-[36px]">{t('activity.title')}</h1>
        <p className="text-[16px] leading-[1.6] text-[#637780]">
          {t('activity.intro')}
        </p>
      </header>

      <nav aria-label={t('activity.sections')} className="flex w-fit gap-2 rounded-full border border-[#DFE8EB] bg-white p-1.5">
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
