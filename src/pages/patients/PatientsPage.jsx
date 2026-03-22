import { useState, useEffect, useCallback } from 'react';
import { patientsApi } from '../../api/patients';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, Eye, X, RefreshCw } from 'lucide-react';
import styles from './PatientsPage.module.css';

// ─── Constants ───────────────────────────────────────────────
const GENDER_LABELS  = { M: 'Male', F: 'Female', O: 'Other' };
const GENDER_OPTIONS = [
  { value: 'M', label: 'Male' },
  { value: 'F', label: 'Female' },
  { value: 'O', label: 'Other' },
];
const EMPTY_FORM = {
  first_name: '', last_name: '', date_of_birth: '',
  gender: 'M', national_id: '', phone_number: '',
  email: '', address: '',
};

export default function PatientsPage() {
  const { isAdmin } = useAuth();

  const [tab, setTab]               = useState('active'); // 'active' | 'deleted'
  const [patients, setPatients]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch]         = useState('');

  // Modal states
  const [showRegister, setShowRegister] = useState(false);
  const [showEdit, setShowEdit]         = useState(false);
  const [showDetail, setShowDetail]     = useState(false);
  const [showDelete, setShowDelete]     = useState(false);
  const [showReactivate, setShowReactivate] = useState(false);
  const [selected, setSelected]         = useState(null);

  // Form states
  const [form, setForm]             = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError]   = useState('');
  const [submitting, setSubmitting] = useState(false);

  // ─── Load patients ────────────────────────────────────────
  const loadPatients = useCallback(async (q = '', currentTab = tab) => {
    setLoading(true);
    try {
      if (currentTab === 'deleted') {
        const { data } = await patientsApi.listDeleted();
        setPatients(data);
      } else {
        const { data } = await patientsApi.list(q);
        setPatients(data);
      }
    } catch {
      toast.error('Failed to load patients.');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    loadPatients(search, tab);
  }, [tab]);

  // ─── Search debounce (active tab only) ───────────────────
  useEffect(() => {
    if (tab !== 'active') return;
    const timer = setTimeout(() => {
      setSearch(searchInput);
      loadPatients(searchInput, 'active');
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // ─── Field error extractor ────────────────────────────────
  const extractErrors = (errData) => {
    if (!errData) return {};
    const fields = {};
    ['first_name','last_name','date_of_birth','gender',
     'national_id','phone_number','email','address'].forEach(key => {
      if (errData[key]) fields[key] = Array.isArray(errData[key])
        ? errData[key][0] : errData[key];
    });
    return fields;
  };

  // ─── Register ─────────────────────────────────────────────
  const handleRegister = async (e) => {
    e.preventDefault();
    setFormError(''); setFieldErrors({}); setSubmitting(true);
    try {
      await patientsApi.create(form);
      toast.success('Patient registered successfully.');
      setShowRegister(false);
      setForm(EMPTY_FORM);
      loadPatients(search, 'active');
    } catch (err) {
      const d = err.response?.data;
      setFieldErrors(extractErrors(d));
      setFormError(d?.detail || '');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Edit ─────────────────────────────────────────────────
  const openEdit = (patient) => {
    setSelected(patient);
    setForm({
      first_name:    patient.first_name    || '',
      last_name:     patient.last_name     || '',
      date_of_birth: patient.date_of_birth || '',
      gender:        patient.gender        || 'M',
      national_id:   patient.national_id   || '',
      phone_number:  patient.phone_number  || '',
      email:         patient.email         || '',
      address:       patient.address       || '',
    });
    setFieldErrors({});
    setFormError('');
    setShowEdit(true);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setFormError(''); setFieldErrors({}); setSubmitting(true);
    try {
      await patientsApi.update(selected.id, form);
      toast.success('Patient updated successfully.');
      setShowEdit(false);
      loadPatients(search, tab);
    } catch (err) {
      const d = err.response?.data;
      setFieldErrors(extractErrors(d));
      setFormError(d?.detail || '');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Detail ───────────────────────────────────────────────
  const openDetail = (patient) => {
    setSelected(patient);
    setShowDetail(true);
  };

  // ─── Delete ───────────────────────────────────────────────
  const openDelete = (patient) => {
    setSelected(patient);
    setShowDelete(true);
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await patientsApi.delete(selected.id);
      toast.success(`${selected.full_name}'s record deleted.`);
      setShowDelete(false);
      loadPatients(search, 'active');
    } catch {
      toast.error('Failed to delete patient record.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Reactivate ───────────────────────────────────────────
  const openReactivate = (patient) => {
    setSelected(patient);
    setShowReactivate(true);
  };

  const handleReactivate = async () => {
    setSubmitting(true);
    try {
      await patientsApi.reactivate(selected.id);
      toast.success(`${selected.full_name} reactivated successfully.`);
      setShowReactivate(false);
      loadPatients('', 'deleted');
    } catch {
      toast.error('Failed to reactivate patient.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Shared form field updater ────────────────────────────
  const setField = (key, val) => {
    setForm(p => ({ ...p, [key]: val }));
    setFieldErrors(p => ({ ...p, [key]: undefined }));
  };

  // ─── Tab switch ───────────────────────────────────────────
  const handleTabSwitch = (newTab) => {
    setTab(newTab);
    setSearchInput('');
    setSearch('');
  };

  // ─── Render ───────────────────────────────────────────────
  return (
    <div className={styles.page}>

      {/* ── Header ───────────────────────────────────────── */}
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Patients</h2>
          <p className={styles.sub}>
            {patients.length} {tab === 'deleted' ? 'deleted' : ''} patient{patients.length !== 1 ? 's' : ''} found
          </p>
        </div>
        {tab === 'active' && (
          <button className={styles.addBtn} onClick={() => {
            setForm(EMPTY_FORM); setFieldErrors({}); setFormError(''); setShowRegister(true);
          }}>
            <Plus size={16} /> Register Patient
          </button>
        )}
      </div>

      {/* ── Tabs ─────────────────────────────────────────── */}
      {isAdmin && (
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${tab === 'active' ? styles.tabActive : ''}`}
            onClick={() => handleTabSwitch('active')}
          >
            Active Patients
          </button>
          <button
            className={`${styles.tab} ${tab === 'deleted' ? styles.tabActive : ''}`}
            onClick={() => handleTabSwitch('deleted')}
          >
            Deleted Patients
          </button>
        </div>
      )}

      {/* ── Search (active tab only) ──────────────────────── */}
      {tab === 'active' && (
        <div className={styles.searchWrap}>
          <Search size={15} className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            placeholder="Search by name, phone number or national ID..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
          />
        </div>
      )}

      {/* ── Table ────────────────────────────────────────── */}
      <div className={styles.tableWrap}>
        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.spinner} />
            <span>Loading patients...</span>
          </div>
        ) : patients.length === 0 ? (
          <div className={styles.emptyState}>
            {tab === 'deleted'
              ? 'No deleted patients found.'
              : searchInput
                ? `No patients found for "${searchInput}".`
                : 'No patients registered yet.'}
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Age</th>
                <th>Gender</th>
                <th>National ID</th>
                <th>Phone</th>
                <th>Email</th>
                <th>{tab === 'deleted' ? 'Deleted' : 'Registered'}</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {patients.map(patient => (
                <tr key={patient.id} className={tab === 'deleted' ? styles.deletedRow : ''}>
                  <td>
                    <div className={styles.nameCell}>
                      <div className={`${styles.avatar} ${tab === 'deleted' ? styles.avatarDeleted : ''}`}>
                        {patient.first_name?.charAt(0) || '?'}
                      </div>
                      <span>{patient.full_name}</span>
                    </div>
                  </td>
                  <td>{patient.age} yrs</td>
                  <td>
                    <span className={`${styles.genderBadge} ${styles[`gender${patient.gender}`]}`}>
                      {GENDER_LABELS[patient.gender] || patient.gender}
                    </span>
                  </td>
                  <td className={styles.mono}>{patient.national_id}</td>
                  <td>{patient.phone_number}</td>
                  <td>{patient.email || '—'}</td>
                  <td>
                    {tab === 'deleted'
                      ? new Date(patient.deleted_at).toLocaleDateString('en-KE')
                      : new Date(patient.created_at).toLocaleDateString('en-KE')}
                  </td>
                  <td>
                    <div className={styles.actions}>
                      {tab === 'active' ? (
                        <>
                          <button className={styles.actionBtn} title="View" onClick={() => openDetail(patient)}>
                            <Eye size={14} />
                          </button>
                          <button className={styles.actionBtn} title="Edit" onClick={() => openEdit(patient)}>
                            <Pencil size={14} />
                          </button>
                          {isAdmin && (
                            <button className={`${styles.actionBtn} ${styles.danger}`} title="Delete" onClick={() => openDelete(patient)}>
                              <Trash2 size={14} />
                            </button>
                          )}
                        </>
                      ) : (
                        <button className={`${styles.actionBtn} ${styles.reactivate}`} title="Reactivate" onClick={() => openReactivate(patient)}>
                          <RefreshCw size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Register Modal ───────────────────────────────── */}
      {showRegister && (
        <Modal title="Register New Patient" onClose={() => setShowRegister(false)}>
          <PatientForm
            form={form} setField={setField}
            fieldErrors={fieldErrors} formError={formError}
            submitting={submitting} onSubmit={handleRegister}
            onCancel={() => setShowRegister(false)}
            submitLabel="Register Patient"
          />
        </Modal>
      )}

      {/* ── Edit Modal ───────────────────────────────────── */}
      {showEdit && selected && (
        <Modal title={`Edit — ${selected.full_name}`} onClose={() => setShowEdit(false)}>
          <PatientForm
            form={form} setField={setField}
            fieldErrors={fieldErrors} formError={formError}
            submitting={submitting} onSubmit={handleEdit}
            onCancel={() => setShowEdit(false)}
            submitLabel="Save Changes"
          />
        </Modal>
      )}

      {/* ── Detail Modal ─────────────────────────────────── */}
      {showDetail && selected && (
        <Modal title="Patient Details" onClose={() => setShowDetail(false)}>
          <div className={styles.detailGrid}>
            <DetailRow label="Full Name"    value={selected.full_name} />
            <DetailRow label="Age"          value={`${selected.age} years`} />
            <DetailRow label="Gender"       value={GENDER_LABELS[selected.gender]} />
            <DetailRow label="Date of Birth" value={selected.date_of_birth} />
            <DetailRow label="National ID"  value={selected.national_id} />
            <DetailRow label="Phone"        value={selected.phone_number} />
            <DetailRow label="Email"        value={selected.email || '—'} />
            <DetailRow label="Address"      value={selected.address || '—'} fullWidth />
            <DetailRow label="Registered"   value={new Date(selected.created_at).toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' })} />
            <DetailRow label="Last Updated" value={new Date(selected.updated_at).toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' })} />
          </div>
          <div className={styles.detailFooter}>
            <button className={styles.cancelBtn} onClick={() => setShowDetail(false)}>Close</button>
            <button className={styles.submitBtn} onClick={() => { setShowDetail(false); openEdit(selected); }}>
              Edit Patient
            </button>
          </div>
        </Modal>
      )}

      {/* ── Delete Confirm ───────────────────────────────── */}
      {showDelete && selected && (
        <Modal title="Delete Patient Record" onClose={() => setShowDelete(false)}>
          <div className={styles.confirmBody}>
            <div className={styles.confirmWarning}>⚠️ This action cannot be undone.</div>
            <p>Are you sure you want to delete the record for <strong>{selected.full_name}</strong>? They will be removed from the active patient list.</p>
            <div className={styles.confirmActions}>
              <button className={styles.cancelBtn} onClick={() => setShowDelete(false)}>Cancel</button>
              <button className={styles.deleteBtn} onClick={handleDelete} disabled={submitting}>
                {submitting ? 'Deleting...' : 'Yes, Delete Record'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Reactivate Confirm ───────────────────────────── */}
      {showReactivate && selected && (
        <Modal title="Reactivate Patient" onClose={() => setShowReactivate(false)}>
          <div className={styles.confirmBody}>
            <div className={styles.confirmSuccess}>✓ This will restore the patient record.</div>
            <p>Are you sure you want to reactivate <strong>{selected.full_name}</strong>? They will reappear in the active patients list.</p>
            <div className={styles.confirmActions}>
              <button className={styles.cancelBtn} onClick={() => setShowReactivate(false)}>Cancel</button>
              <button className={styles.reactivateBtn} onClick={handleReactivate} disabled={submitting}>
                {submitting ? 'Reactivating...' : 'Yes, Reactivate'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Patient Form ─────────────────────────────────────────────
function PatientForm({ form, setField, fieldErrors, formError, submitting, onSubmit, onCancel, submitLabel }) {
  return (
    <form onSubmit={onSubmit} className={styles.form}>
      {formError && <div className={styles.formError}>{formError}</div>}
      <div className={styles.row}>
        <Field label="First Name *" error={fieldErrors?.first_name}>
          <input className={`form-input ${fieldErrors?.first_name ? 'error' : ''}`}
            value={form.first_name} onChange={e => setField('first_name', e.target.value)} />
        </Field>
        <Field label="Last Name *" error={fieldErrors?.last_name}>
          <input className={`form-input ${fieldErrors?.last_name ? 'error' : ''}`}
            value={form.last_name} onChange={e => setField('last_name', e.target.value)} />
        </Field>
      </div>
      <div className={styles.row}>
        <Field label="Date of Birth *" error={fieldErrors?.date_of_birth}>
          <input type="date" className={`form-input ${fieldErrors?.date_of_birth ? 'error' : ''}`}
            value={form.date_of_birth} onChange={e => setField('date_of_birth', e.target.value)} />
        </Field>
        <Field label="Gender *" error={fieldErrors?.gender}>
          <select className={`form-input ${fieldErrors?.gender ? 'error' : ''}`}
            value={form.gender} onChange={e => setField('gender', e.target.value)}>
            {GENDER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>
      </div>
      <div className={styles.row}>
        <Field label="National ID *" error={fieldErrors?.national_id} hint="7 or 8 digits">
          <input className={`form-input ${fieldErrors?.national_id ? 'error' : ''}`}
            placeholder="e.g. 12345678"
            value={form.national_id} onChange={e => setField('national_id', e.target.value)} />
        </Field>
        <Field label="Phone Number *" error={fieldErrors?.phone_number} hint="07XXXXXXXX or 2547XXXXXXXX">
          <input type="tel" className={`form-input ${fieldErrors?.phone_number ? 'error' : ''}`}
            placeholder="e.g. 0712345678"
            value={form.phone_number} onChange={e => setField('phone_number', e.target.value)} />
        </Field>
      </div>
      <Field label="Email" error={fieldErrors?.email} hint="Optional">
        <input type="email" className={`form-input ${fieldErrors?.email ? 'error' : ''}`}
          placeholder="patient@example.com"
          value={form.email} onChange={e => setField('email', e.target.value)} />
      </Field>
      <Field label="Address" error={fieldErrors?.address} hint="Optional">
        <textarea className={`form-input ${styles.textarea} ${fieldErrors?.address ? 'error' : ''}`}
          placeholder="e.g. Mombasa, Kenya" rows={2}
          value={form.address} onChange={e => setField('address', e.target.value)} />
      </Field>
      <div className={styles.modalFooter}>
        <button type="button" className={styles.cancelBtn} onClick={onCancel}>Cancel</button>
        <button type="submit" className={styles.submitBtn} disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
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

function Field({ label, error, hint, children }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      {children}
      {hint && !error && <span className={styles.hint}>{hint}</span>}
      {error && <span className="form-error">{error}</span>}
    </div>
  );
}

function DetailRow({ label, value, fullWidth }) {
  return (
    <div className={`${styles.detailRow} ${fullWidth ? styles.fullWidth : ''}`}>
      <span className={styles.detailLabel}>{label}</span>
      <span className={styles.detailValue}>{value}</span>
    </div>
  );
}