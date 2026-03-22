import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, UserCircle, Calendar,
  Stethoscope, Pill, FileText, LogOut, Cross, X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Sidebar.module.css';

const NAV_ITEMS = [
  { label: 'Dashboard',      icon: LayoutDashboard, to: '/dashboard',       roles: ['admin', 'doctor', 'receptionist'] },
  { label: 'Staff',          icon: Users,           to: '/staff',           roles: ['admin'] },
  { label: 'Patients',       icon: UserCircle,      to: '/patients',        roles: ['admin', 'doctor', 'receptionist'] },
  { label: 'Appointments',   icon: Calendar,        to: '/appointments',    roles: ['admin', 'doctor', 'receptionist'] },
  { label: 'Consultations',  icon: Stethoscope,     to: '/consultations',   roles: ['admin', 'doctor'] },
  { label: 'Prescriptions',  icon: Pill,            to: '/prescriptions',   roles: ['admin', 'doctor'] },
  { label: 'Medical Records',icon: FileText,        to: '/medical-records', roles: ['admin', 'doctor', 'receptionist'] },
];

const ROLE_LABELS  = { admin: 'Administrator', doctor: 'Doctor', receptionist: 'Receptionist' };
const ROLE_COLORS  = { admin: 'var(--color-admin)', doctor: 'var(--color-primary)', receptionist: 'var(--color-accent-dark)' };

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const visibleItems = NAV_ITEMS.filter(item => item.roles.includes(user?.role));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <aside className={`${styles.sidebar} ${open ? styles.open : ''}`}>
      {/* ─── Brand ─────────────────────────────── */}
      <div className={styles.brand}>
        <div className={styles.brandIcon}>
          <Cross size={18} strokeWidth={2.5} />
        </div>
        <div className={styles.brandText}>
          <span className={styles.brandName}>Royal West</span>
          <span className={styles.brandSub}>Medical Center</span>
        </div>
        {/* Close button — mobile only */}
        <button className={styles.closeBtn} onClick={onClose}>
          <X size={18} />
        </button>
      </div>

      {/* ─── Nav ───────────────────────────────── */}
      <nav className={styles.nav}>
        <span className={styles.navLabel}>Navigation</span>
        {visibleItems.map(({ label, icon: Icon, to }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.active : ''}`
            }
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* ─── User footer ───────────────────────── */}
      <div className={styles.footer}>
        <NavLink to="/profile" className={styles.userCard}>
          <div className={styles.avatar}>
            {user?.full_name?.charAt(0) || user?.username?.charAt(0) || '?'}
          </div>
          <div className={styles.userInfo}>
            <span className={styles.userName}>
              {user?.full_name || user?.username}
            </span>
            <span className={styles.userRole} style={{ color: ROLE_COLORS[user?.role] }}>
              {ROLE_LABELS[user?.role] || user?.role}
            </span>
          </div>
        </NavLink>
        <button className={styles.logoutBtn} onClick={handleLogout} title="Logout">
          <LogOut size={17} strokeWidth={1.8} />
        </button>
      </div>
    </aside>
  );
}