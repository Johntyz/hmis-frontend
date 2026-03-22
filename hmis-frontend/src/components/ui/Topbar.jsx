import { useLocation } from 'react-router-dom';
import { Bell, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Topbar.module.css';

const PAGE_TITLES = {
  '/dashboard':       'Dashboard',
  '/staff':           'Staff Management',
  '/patients':        'Patients',
  '/appointments':    'Appointments',
  '/consultations':   'Consultations',
  '/prescriptions':   'Prescriptions',
  '/medical-records': 'Medical Records',
  '/profile':         'My Profile',
};

export default function Topbar({ onMenuClick }) {
  const { user } = useAuth();
  const location = useLocation();

  const title  = PAGE_TITLES[location.pathname] || 'Royal West Medical Center';
  const now    = new Date();
  const dateStr = now.toLocaleDateString('en-KE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <header className={styles.topbar}>
      <div className={styles.left}>
        {/* Hamburger — mobile only */}
        <button className={styles.menuBtn} onClick={onMenuClick} title="Menu">
          <Menu size={20} strokeWidth={1.8} />
        </button>
        <div>
          <h1 className={styles.title}>{title}</h1>
          <span className={styles.date}>{dateStr}</span>
        </div>
      </div>

      <div className={styles.right}>
        <button className={styles.iconBtn} title="Notifications">
          <Bell size={18} strokeWidth={1.8} />
          <span className={styles.badge} />
        </button>
        <div className={styles.userChip}>
          <div className={styles.chipAvatar}>
            {user?.full_name?.charAt(0) || user?.username?.charAt(0) || '?'}
          </div>
          <span className={styles.chipName}>
            {user?.full_name || user?.username}
          </span>
        </div>
      </div>
    </header>
  );
}