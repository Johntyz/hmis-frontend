import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Cross, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Login.module.css';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  const [form, setForm]         = useState({ username: '', password: '' });
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  const from = location.state?.from?.pathname || '/dashboard';

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) {
      setError('Please enter your username and password.');
      return;
    }

    setLoading(true);
    try {
      await login(form.username, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.detail || 'Login failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      {/* ─── Left panel ──────────────────────────────── */}
      <div className={styles.left}>
        <div className={styles.leftContent}>
          <div className={styles.leftBrand}>
            <Cross size={32} strokeWidth={2} />
          </div>
          <h2 className={styles.leftTitle}>
            Compassionate care,<br />powered by precision.
          </h2>
          <p className={styles.leftSub}>
            Royal West Medical Center's clinical management system —
            built for staff, designed for patients.
          </p>
          <div className={styles.leftStats}>
            {[
              { label: 'Modules', value: '6' },
              { label: 'Roles', value: '3' },
              { label: 'Secure', value: 'JWT' },
            ].map(s => (
              <div key={s.label} className={styles.stat}>
                <span className={styles.statValue}>{s.value}</span>
                <span className={styles.statLabel}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Right panel / Form ───────────────────────── */}
      <div className={styles.right}>
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardIcon}>
              <Cross size={20} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className={styles.cardTitle}>Welcome back</h1>
              <p className={styles.cardSub}>Sign in to Royal West HMIS</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            {error && (
              <div className={styles.errorBanner}>
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="username">Username</label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                autoFocus
                className={`form-input ${error ? 'error' : ''}`}
                placeholder="Enter your username"
                value={form.username}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <div className={styles.passwordWrap}>
                <input
                  id="password"
                  name="password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`form-input ${error ? 'error' : ''}`}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setShowPw(v => !v)}
                  tabIndex={-1}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className={styles.submitBtn}
              disabled={loading}
            >
              {loading ? (
                <span className={styles.btnSpinner} />
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className={styles.hint}>
            Contact your administrator if you have trouble logging in.
          </p>
        </div>
      </div>
    </div>
  );
}
