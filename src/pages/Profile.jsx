import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';
import styles from './Profile.module.css';

const ROLE_LABELS = {
  admin:        'Administrator',
  doctor:       'Doctor',
  receptionist: 'Receptionist',
};

export default function ProfilePage() {
  const { user } = useAuth();

  const [profile, setProfile]       = useState(null);
  const [loadingProfile, setLP]     = useState(true);

  const [editForm, setEditForm]     = useState({});
  const [editLoading, setEL]        = useState(false);
  const [editSuccess, setES]        = useState('');
  const [editError, setEE]          = useState('');

  const [pwForm, setPwForm]         = useState({ old_password: '', new_password: '', confirm_new_password: '' });
  const [pwLoading, setPL]          = useState(false);
  const [pwSuccess, setPS]          = useState('');
  const [pwError, setPE]            = useState('');

  // ─── Load profile ──────────────────────────────────────────
  useEffect(() => {
    authApi.me()
      .then(({ data }) => {
        setProfile(data);
        setEditForm({
          first_name:   data.first_name || '',
          last_name:    data.last_name  || '',
          email:        data.email      || '',
          phone_number: data.phone_number || '',
        });
      })
      .catch(() => {})
      .finally(() => setLP(false));
  }, []);

  // ─── Update profile ────────────────────────────────────────
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEL(true); setEE(''); setES('');
    try {
      const { data } = await authApi.updateMe(editForm);
      setProfile(data);
      setES('Profile updated successfully.');
    } catch (err) {
      setEE(err.response?.data?.detail || 'Failed to update profile.');
    } finally {
      setEL(false);
    }
  };

  // ─── Change password ───────────────────────────────────────
  const handlePwSubmit = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm_new_password) {
      setPE('New passwords do not match.'); return;
    }
    setPL(true); setPE(''); setPS('');
    try {
      await authApi.changePassword(pwForm);
      setPS('Password changed successfully.');
      setPwForm({ old_password: '', new_password: '', confirm_new_password: '' });
    } catch (err) {
      const data = err.response?.data;
      setPE(data?.detail || data?.old_password?.[0] || 'Failed to change password.');
    } finally {
      setPL(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* ─── Profile header ──────────────────────────── */}
      <div className={styles.header}>
        <div className={styles.avatar}>
          {profile?.first_name?.charAt(0) || profile?.username?.charAt(0) || '?'}
        </div>
        <div>
          <h2 className={styles.name}>
            {profile?.first_name} {profile?.last_name}
          </h2>
          <div className={styles.meta}>
            <span className={styles.username}>@{profile?.username}</span>
            <span className={`${styles.roleBadge} ${styles[profile?.role]}`}>
              {ROLE_LABELS[profile?.role] || profile?.role}
            </span>
          </div>
        </div>
      </div>

      <div className={styles.grid}>
        {/* ─── Edit profile ──────────────────────── */}
        <div className={styles.card}>
          <h3 className={styles.cardTitle}>Personal Information</h3>

          {editSuccess && <div className={styles.successBanner}>{editSuccess}</div>}
          {editError   && <div className={styles.errorBanner}>{editError}</div>}

          <form onSubmit={handleEditSubmit} className={styles.form}>
            <div className={styles.row}>
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  className="form-input"
                  value={editForm.first_name}
                  onChange={e => setEditForm(p => ({ ...p, first_name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  className="form-input"
                  value={editForm.last_name}
                  onChange={e => setEditForm(p => ({ ...p, last_name: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={editForm.email}
                onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-input"
                value={editForm.phone_number}
                onChange={e => setEditForm(p => ({ ...p, phone_number: e.target.value }))}
              />
            </div>

            <button type="submit" className={styles.saveBtn} disabled={editLoading}>
              {editLoading ? <span className={styles.btnSpinner} /> : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* ─── Change password ───────────────────── */}
        <div className={styles.card}>
          <h3 className={styles.cardTitle}>Change Password</h3>

          {pwSuccess && <div className={styles.successBanner}>{pwSuccess}</div>}
          {pwError   && <div className={styles.errorBanner}>{pwError}</div>}

          <form onSubmit={handlePwSubmit} className={styles.form}>
            {['old_password', 'new_password', 'confirm_new_password'].map(field => (
              <div className="form-group" key={field}>
                <label className="form-label">
                  {field === 'old_password'          ? 'Current Password'  :
                   field === 'new_password'           ? 'New Password'      :
                                                       'Confirm New Password'}
                </label>
                <input
                  type="password"
                  className="form-input"
                  value={pwForm[field]}
                  onChange={e => setPwForm(p => ({ ...p, [field]: e.target.value }))}
                  autoComplete={field === 'old_password' ? 'current-password' : 'new-password'}
                />
              </div>
            ))}

            <button type="submit" className={styles.saveBtn} disabled={pwLoading}>
              {pwLoading ? <span className={styles.btnSpinner} /> : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
