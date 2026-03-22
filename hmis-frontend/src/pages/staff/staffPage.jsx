import { useState, useEffect } from 'react';
import { staffApi } from '../../api/staff';
import toast from 'react-hot-toast';
import {
  Plus, Search, Pencil, Trash2, KeyRound, X, Eye, EyeOff
} from 'lucide-react';
import styles from './StaffPage.module.css';

// ─── Constants ───────────────────────────────────────────────
const ROLE_LABELS   = { doctor: 'Doctor', receptionist: 'Receptionist' };
const ROLE_OPTIONS  = ['doctor', 'receptionist'];
const EMPTY_CREATE  = { first_name: '', last_name: '', username: '', email: '', phone_number: '', role: 'doctor', password: '', confirm_password: '' };
const EMPTY_RESET   = { new_password: '', confirm_new_password: '' };

// ─── Helpers ─────────────────────────────────────────────────
function RoleBadge({ role }) {
  return (
    <span className={`${styles.badge} ${styles[role]}`}>
      {ROLE_LABELS[role] || role}
    </span>
  );
}

function StatusBadge({ isActive }) {
  return (
    <span className={`${styles.badge} ${isActive ? styles.active : styles.inactive}`}>
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}

export default function StaffPage() {
  const [staff, setStaff]           = useState([]);
  const [filtered, setFiltered]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  // Modal states
  const [showAdd, setShowAdd]             = useState(false);
  const [showEdit, setShowEdit]           = useState(false);
  const [showReset, setShowReset]         = useState(false);
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [selected, setSelected]           = useState(null);

  // Form states
  const [createForm, setCreateForm] = useState(EMPTY_CREATE);
  const [editForm, setEditForm]     = useState({});
  const [resetForm, setResetForm]   = useState(EMPTY_RESET);
  const [formError, setFormError]   = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Password visibility
  const [showPw, setShowPw]   = useState({});

  // ─── Load staff ──────────────────────────────────────────
  const loadStaff = async () => {
    setLoading(true);
    try {
      const { data } = await staffApi.list();
      setStaff(data);
    } catch {
      toast.error('Failed to load staff.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadStaff(); }, []);

  // ─── Filter ──────────────────────────────────────────────
  useEffect(() => {
    let result = [...staff];
    if (roleFilter !== 'all') {
      result = result.filter(s => s.role === roleFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(s =>
        s.first_name?.toLowerCase().includes(q) ||
        s.last_name?.toLowerCase().includes(q)  ||
        s.username?.toLowerCase().includes(q)   ||
        s.email?.toLowerCase().includes(q)
      );
    }
    setFiltered(result);
  }, [staff, search, roleFilter]);

  // ─── Create ──────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    if (createForm.password !== createForm.confirm_password) {
      setFormError('Passwords do not match.'); return;
    }
    setSubmitting(true);
    try {
      await staffApi.create(createForm);
      toast.success('Staff member created.');
      setShowAdd(false);
      setCreateForm(EMPTY_CREATE);
      loadStaff();
    } catch (err) {
      const d = err.response?.data;
      setFormError(d?.detail || d?.username?.[0] || d?.email?.[0] || 'Failed to create staff.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Edit ────────────────────────────────────────────────
  const openEdit = (member) => {
    setSelected(member);
    setEditForm({
      first_name:   member.first_name   || '',
      last_name:    member.last_name    || '',
      username:     member.username     || '',
      email:        member.email        || '',
      phone_number: member.phone_number || '',
      role:         member.role,
    });
    setFormError('');
    setShowEdit(true);
  };

const handleEdit = async (e) => {
  e.preventDefault();
  setFormError('');
  setSubmitting(true);
  try {
    await staffApi.update(selected.id, editForm);
    toast.success('Staff member updated.');
    setShowEdit(false);
    loadStaff();
  } catch (err) {
    const d = err.response?.data;
    // Show the full error so we can see exactly what backend says
    const msg = d?.detail
      || d?.email?.[0]
      || d?.username?.[0]
      || d?.role?.[0]
      || d?.phone_number?.[0]
      || JSON.stringify(d)
      || 'Failed to update staff.';
    setFormError(msg);
  } finally {
    setSubmitting(false);
  }
};

  // ─── Reset password ──────────────────────────────────────
  const openReset = (member) => {
    setSelected(member);
    setResetForm(EMPTY_RESET);
    setFormError('');
    setShowReset(true);
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setFormError('');
    if (resetForm.new_password !== resetForm.confirm_new_password) {
      setFormError('Passwords do not match.'); return;
    }
    setSubmitting(true);
    try {
      await staffApi.resetPassword(selected.id, resetForm);
      toast.success('Password reset successfully.');
      setShowReset(false);
    } catch (err) {
      const d = err.response?.data;
      setFormError(d?.detail || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Deactivate ──────────────────────────────────────────
  const openDeactivate = (member) => {
    setSelected(member);
    setShowDeactivate(true);
  };

  const handleDeactivate = async () => {
    setSubmitting(true);
    try {
      await staffApi.deactivate(selected.id);
      toast.success(`${selected.first_name} ${selected.last_name} deactivated.`);
      setShowDeactivate(false);
      loadStaff();
    } catch {
      toast.error('Failed to deactivate staff member.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Render ──────────────────────────────────────────────
  return (
    <div className={styles.page}>

      {/* ── Header ─────────────────────────────────────── */}
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Staff Management</h2>
          <p className={styles.sub}>{staff.length} active staff member{staff.length !== 1 ? 's' : ''}</p>
        </div>
        <button className={styles.addBtn} onClick={() => { setCreateForm(EMPTY_CREATE); setFormError(''); setShowAdd(true); }}>
          <Plus size={16} /> Add Staff
        </button>
      </div>

      {/* ── Filters ────────────────────────────────────── */}
      <div className={styles.filters}>
        <div className={styles.searchWrap}>
          <Search size={15} className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            placeholder="Search by name, username or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className={styles.roleFilters}>
          {['all', 'doctor', 'receptionist'].map(r => (
            <button
              key={r}
              className={`${styles.filterBtn} ${roleFilter === r ? styles.filterActive : ''}`}
              onClick={() => setRoleFilter(r)}
            >
              {r === 'all' ? 'All' : ROLE_LABELS[r]}
            </button>
          ))}
        </div>
      </div>

      {/* ── Table ──────────────────────────────────────── */}
      <div className={styles.tableWrap}>
        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.spinner} />
            <span>Loading staff...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className={styles.emptyState}>
            <span>No staff members found.</span>
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Role</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(member => (
                <tr key={member.id}>
                  <td>
                    <div className={styles.nameCell}>
                      <div className={styles.avatar}>
                        {member.first_name?.charAt(0) || '?'}
                      </div>
                      <span>{member.first_name} {member.last_name}</span>
                    </div>
                  </td>
                  <td className={styles.mono}>@{member.username}</td>
                  <td><RoleBadge role={member.role} /></td>
                  <td>{member.email}</td>
                  <td>{member.phone_number || '—'}</td>
                  <td><StatusBadge isActive={member.is_active} /></td>
                  <td>
                    <div className={styles.actions}>
                      <button className={styles.actionBtn} title="Edit" onClick={() => openEdit(member)}>
                        <Pencil size={14} />
                      </button>
                      <button className={styles.actionBtn} title="Reset Password" onClick={() => openReset(member)}>
                        <KeyRound size={14} />
                      </button>
                      <button className={`${styles.actionBtn} ${styles.danger}`} title="Deactivate" onClick={() => openDeactivate(member)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Add Staff Modal ─────────────────────────────── */}
      {showAdd && (
        <Modal title="Add Staff Member" onClose={() => setShowAdd(false)}>
          <form onSubmit={handleCreate} className={styles.form}>
            {formError && <div className={styles.formError}>{formError}</div>}
            <div className={styles.row}>
              <Field label="First Name" required>
                <input className="form-input" value={createForm.first_name} onChange={e => setCreateForm(p => ({ ...p, first_name: e.target.value }))} />
              </Field>
              <Field label="Last Name" required>
                <input className="form-input" value={createForm.last_name} onChange={e => setCreateForm(p => ({ ...p, last_name: e.target.value }))} />
              </Field>
            </div>
            <Field label="Username" required>
              <input className="form-input" value={createForm.username} onChange={e => setCreateForm(p => ({ ...p, username: e.target.value }))} />
            </Field>
            <Field label="Email" required>
              <input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm(p => ({ ...p, email: e.target.value }))} />
            </Field>
            <Field label="Phone Number">
              <input type="tel" className="form-input" placeholder="+254..." value={createForm.phone_number} onChange={e => setCreateForm(p => ({ ...p, phone_number: e.target.value }))} />
            </Field>
            <Field label="Role" required>
              <select className="form-input" value={createForm.role} onChange={e => setCreateForm(p => ({ ...p, role: e.target.value }))}>
                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </Field>
            <div className={styles.row}>
              <Field label="Password" required>
                <PasswordInput value={createForm.password} onChange={v => setCreateForm(p => ({ ...p, password: v }))} id="cp1" showPw={showPw} setShowPw={setShowPw} />
              </Field>
              <Field label="Confirm Password" required>
                <PasswordInput value={createForm.confirm_password} onChange={v => setCreateForm(p => ({ ...p, confirm_password: v }))} id="cp2" showPw={showPw} setShowPw={setShowPw} />
              </Field>
            </div>
            <ModalFooter onCancel={() => setShowAdd(false)} submitting={submitting} label="Create Staff" />
          </form>
        </Modal>
      )}

      {/* ── Edit Staff Modal ────────────────────────────── */}
      {showEdit && selected && (
        <Modal title={`Edit — ${selected.first_name} ${selected.last_name}`} onClose={() => setShowEdit(false)}>
          <form onSubmit={handleEdit} className={styles.form}>
            {formError && <div className={styles.formError}>{formError}</div>}
            <div className={styles.row}>
              <Field label="First Name">
                <input className="form-input" value={editForm.first_name} onChange={e => setEditForm(p => ({ ...p, first_name: e.target.value }))} />
              </Field>
              <Field label="Last Name">
                <input className="form-input" value={editForm.last_name} onChange={e => setEditForm(p => ({ ...p, last_name: e.target.value }))} />
              </Field>
            </div>
            <Field label="Username">
              <input className="form-input" value={editForm.username} onChange={e => setEditForm(p => ({ ...p, username: e.target.value }))} />
            </Field>
            <Field label="Email">
              <input type="email" className="form-input" value={editForm.email} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} />
            </Field>
            <Field label="Phone Number">
              <input type="tel" className="form-input" value={editForm.phone_number} onChange={e => setEditForm(p => ({ ...p, phone_number: e.target.value }))} />
            </Field>
            <Field label="Role">
              <select className="form-input" value={editForm.role} onChange={e => setEditForm(p => ({ ...p, role: e.target.value }))}>
                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </Field>
            <ModalFooter onCancel={() => setShowEdit(false)} submitting={submitting} label="Save Changes" />
          </form>
        </Modal>
      )}

      {/* ── Reset Password Modal ────────────────────────── */}
      {showReset && selected && (
        <Modal title={`Reset Password — ${selected.first_name} ${selected.last_name}`} onClose={() => setShowReset(false)}>
          <form onSubmit={handleReset} className={styles.form}>
            {formError && <div className={styles.formError}>{formError}</div>}
            <p className={styles.resetHint}>
              This will override {selected.first_name}'s current password. They will need to use the new password to log in.
            </p>
            <Field label="New Password" required>
              <PasswordInput value={resetForm.new_password} onChange={v => setResetForm(p => ({ ...p, new_password: v }))} id="rp1" showPw={showPw} setShowPw={setShowPw} />
            </Field>
            <Field label="Confirm New Password" required>
              <PasswordInput value={resetForm.confirm_new_password} onChange={v => setResetForm(p => ({ ...p, confirm_new_password: v }))} id="rp2" showPw={showPw} setShowPw={setShowPw} />
            </Field>
            <ModalFooter onCancel={() => setShowReset(false)} submitting={submitting} label="Reset Password" />
          </form>
        </Modal>
      )}

      {/* ── Deactivate Confirm ──────────────────────────── */}
      {showDeactivate && selected && (
        <Modal title="Deactivate Staff Member" onClose={() => setShowDeactivate(false)}>
          <div className={styles.confirmBody}>
            <p>
              Are you sure you want to deactivate{' '}
              <strong>{selected.first_name} {selected.last_name}</strong>?
              They will no longer be able to log in.
            </p>
            <div className={styles.confirmActions}>
              <button className={styles.cancelBtn} onClick={() => setShowDeactivate(false)}>Cancel</button>
              <button className={styles.deactivateBtn} onClick={handleDeactivate} disabled={submitting}>
                {submitting ? 'Deactivating...' : 'Yes, Deactivate'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Shared sub-components ───────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>{title}</h3>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>
        <div className={styles.modalBody}>{children}</div>
      </div>
    </div>
  );
}

function Field({ label, required, children }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}{required && ' *'}</label>
      {children}
    </div>
  );
}

function PasswordInput({ value, onChange, id, showPw, setShowPw }) {
  return (
    <div style={{ position: 'relative' }}>
      <input
        type={showPw[id] ? 'text' : 'password'}
        className="form-input"
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{ paddingRight: '42px' }}
      />
      <button
        type="button"
        onClick={() => setShowPw(p => ({ ...p, [id]: !p[id] }))}
        style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-light)', background: 'none', border: 'none', cursor: 'pointer' }}
      >
        {showPw[id] ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}

function ModalFooter({ onCancel, submitting, label }) {
  return (
    <div className={styles.modalFooter}>
      <button type="button" className={styles.cancelBtn} onClick={onCancel}>Cancel</button>
      <button type="submit" className={styles.submitBtn} disabled={submitting}>
        {submitting ? 'Saving...' : label}
      </button>
    </div>
  );
}