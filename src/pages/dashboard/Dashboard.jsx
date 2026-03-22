import { useAuth } from '../../context/AuthContext';
import styles from './Dashboard.module.css';

const ROLE_WELCOME = {
  admin:        'Here\'s an overview of your clinic\'s activity.',
  doctor:       'Here are your scheduled appointments and recent consultations.',
  receptionist: 'Here\'s today\'s appointment schedule.',
};

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className={styles.page}>
      <div className={styles.welcome}>
        <h2 className={styles.greeting}>
          Good {getTimeOfDay()}, {user?.full_name?.split(' ')[0] || user?.username} 👋
        </h2>
        <p className={styles.sub}>{ROLE_WELCOME[user?.role]}</p>
      </div>

      {/* Stats placeholder — will be populated per module */}
      <div className={styles.statsGrid}>
        {PLACEHOLDER_STATS.map(stat => (
          <div key={stat.label} className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: stat.bg, color: stat.color }}>
              {stat.icon}
            </div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>—</span>
              <span className={styles.statLabel}>{stat.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.placeholder}>
        <p>Dashboard widgets will be added as each module is built.</p>
      </div>
    </div>
  );
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

const PLACEHOLDER_STATS = [
  { label: 'Patients Today',     icon: '👤', bg: '#E8F4FF', color: '#0A6EBD' },
  { label: 'Appointments',       icon: '📅', bg: '#F0FDF4', color: '#16A34A' },
  { label: 'Consultations',      icon: '🩺', bg: '#FFF7ED', color: '#D97706' },
  { label: 'Pending Actions',    icon: '⚡', bg: '#F5F3FF', color: '#7C3AED' },
];
