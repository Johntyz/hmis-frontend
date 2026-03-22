import { useNavigate } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import styles from './Unauthorized.module.css';

export default function UnauthorizedPage() {
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.iconWrap}>
          <ShieldOff size={32} strokeWidth={1.5} />
        </div>
        <h1 className={styles.title}>Access Denied</h1>
        <p className={styles.desc}>
          You don't have permission to view this page.
          Please contact your administrator if you believe this is an error.
        </p>
        <div className={styles.actions}>
          <button className={styles.primaryBtn} onClick={() => navigate('/dashboard')}>
            Go to Dashboard
          </button>
          <button className={styles.secondaryBtn} onClick={() => navigate(-1)}>
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
