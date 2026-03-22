import { useState, useEffect, useCallback } from 'react';
import { appointmentsApi } from '../../api/appointments';
import { patientsApi } from '../../api/patients';
import { staffApi } from '../../api/staff';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import {
  Plus, Eye, Pencil, X, ChevronDown,
  Clock, User, Stethoscope, FileText
} from 'lucide-react';
import styles from './AppointmentsPage.module.css';

// ─── Constants ────────────────────────────────────────────────
const STATUS_CONFIG = {
  scheduled:   { label: 'Scheduled',   color: 'statusScheduled'  },
  confirmed:   { label: 'Confirmed',   color: 'statusConfirmed'  },
  in_progress: { label: 'In Progress', color: 'statusInProgress' },
  completed:   { label: 'Completed',   color: 'statusCompleted'  },
  cancelled:   { label: 'Cancelled',   color: 'statusCancelled'  },
  no_show:     { label: 'No Show',     color: 'statusNoShow'     },
};

const VALID_TRANSITIONS = {
  scheduled:   ['confirmed', 'cancelled'],
  confirmed:   ['in_progress', 'cancelled'],
  in_progress: ['completed', 'no_show'],
  completed:   [],
  cancelled:   [],
  no_show:     [],
};

const DOCTOR_ONLY_STATUSES = ['in_progress', 'completed', 'no_show'];
const TERMINAL_STATUSES    = ['completed', 'cancelled', 'no_show'];
const DURATION_PRESETS     = [15, 30, 45, 60, 90];

const EMPTY_FORM = {
  patient: '', doctor: '', appointment_date: '',
  duration_minutes: 30, reason: '',
};

// ─── Helpers ──────────────────────────────────────────────────
function canTriggerTransition(user, appointment, newStatus) {
  if (DOCTOR_ONLY_STATUSES.includes(newStatus)) {
    return user.role === 'doctor' && appointment.doctor === user.id;
  }
  if (newStatus === 'cancelled') {
    if (user.role === 'doctor') return appointment.doctor === user.id;
    return true;
  }
  if (newStatus === 'confirmed') {
    return user.role === 'admin' || user.role === 'receptionist';
  }
  return false;
}

function toLocalDatetimeInput(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toISOString(localDatetime) {
  if (!localDatetime) return '';
  return new Date(localDatetime).toISOString();
}

// ─── Sub-components ───────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || { label: status, color: 'statusNoShow' };
  return <span className={`${styles.statusBadge} ${styles[cfg.color]}`}>{cfg.label}</span>;
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={`${styles.modal} ${wide ? styles.modalWide : ''}`}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>{title}</h3>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>
        <div className={styles.modalBody}>{children}</div>
      </div>
    </div>
  );
}

function Field({ label, error, hint, children, required }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}{required && ' *'}</label>
      {children}
      {hint && !error && <span className={styles.hint}>{hint}</span>}
      {error && <span className="form-error">{error}</span>}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────
export default function AppointmentsPage() {
  const { user, isAdmin, isDoctor, isReceptionist } = useAuth();
  const canBook = isAdmin || isReceptionist;

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  // Dropdown data
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors]   = useState([]);

  // Modals
  const [showBook, setShowBook]         = useState(false);
  const [showEdit, setShowEdit]         = useState(false);
  const [showDetail, setShowDetail]     = useState(false);
  const [showNotes, setShowNotes]       = useState(false);
  const [showStatus, setShowStatus]     = useState(false);
  const [selected, setSelected]         = useState(null);
  const [pendingStatus, setPendingStatus] = useState(null);

  // Form
  const [form, setForm]             = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError]   = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notes, setNotes]           = useState('');

  // ─── Load appointments ──────────────────────────────────────
  const loadAppointments = useCallback(async (sFilter = statusFilter) => {
    setLoading(true);
    try {
      const params = {};
      if (sFilter !== 'all') params.status = sFilter;
      const { data } = await appointmentsApi.list(params);
      setAppointments(data);
    } catch {
      toast.error('Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { loadAppointments(statusFilter); }, [statusFilter]);

  // ─── Load dropdown data ─────────────────────────────────────
  useEffect(() => {
    if (!canBook) return;
    patientsApi.list().then(({ data }) => setPatients(data)).catch(() => {});
    staffApi.list().then(({ data }) => {
      setDoctors(data.filter(s => s.role === 'doctor' && s.is_active));
    }).catch(() => {});
  }, [canBook]);

  // ─── Book appointment ───────────────────────────────────────
  const handleBook = async (e) => {
    e.preventDefault();
    setFormError(''); setFieldErrors({}); setSubmitting(true);
    try {
      const payload = {
        ...form,
        patient:          parseInt(form.patient),
        doctor:           parseInt(form.doctor),
        appointment_date: toISOString(form.appointment_date),
        duration_minutes: parseInt(form.duration_minutes),
      };
      await appointmentsApi.create(payload);
      toast.success('Appointment booked successfully.');
      setShowBook(false);
      setForm(EMPTY_FORM);
      loadAppointments(statusFilter);
    } catch (err) {
      const d = err.response?.data;
      const fe = {};
      ['patient','doctor','appointment_date','duration_minutes','reason'].forEach(k => {
        if (d?.[k]) fe[k] = Array.isArray(d[k]) ? d[k][0] : d[k];
      });
      setFieldErrors(fe);
      setFormError(d?.detail || '');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Edit appointment ───────────────────────────────────────
  const openEdit = (appt) => {
    setSelected(appt);
    setForm({
      patient:          String(appt.patient),
      doctor:           String(appt.doctor),
      appointment_date: toLocalDatetimeInput(appt.appointment_date),
      duration_minutes: appt.duration_minutes,
      reason:           appt.reason || '',
    });
    setFieldErrors({});
    setFormError('');
    setShowEdit(true);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setFormError(''); setFieldErrors({}); setSubmitting(true);
    try {
      const payload = {
        ...form,
        patient:          parseInt(form.patient),
        doctor:           parseInt(form.doctor),
        appointment_date: toISOString(form.appointment_date),
        duration_minutes: parseInt(form.duration_minutes),
      };
      await appointmentsApi.update(selected.id, payload);
      toast.success('Appointment updated.');
      setShowEdit(false);
      loadAppointments(statusFilter);
    } catch (err) {
      const d = err.response?.data;
      const fe = {};
      ['patient','doctor','appointment_date','duration_minutes','reason'].forEach(k => {
        if (d?.[k]) fe[k] = Array.isArray(d[k]) ? d[k][0] : d[k];
      });
      setFieldErrors(fe);
      setFormError(d?.detail || '');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Status update ──────────────────────────────────────────
  const openStatus = (appt, newStatus) => {
    setSelected(appt);
    setPendingStatus(newStatus);
    setShowStatus(true);
  };

  const handleStatusUpdate = async () => {
    setSubmitting(true);
    try {
      await appointmentsApi.updateStatus(selected.id, pendingStatus);
      toast.success(`Appointment marked as ${STATUS_CONFIG[pendingStatus]?.label}.`);
      setShowStatus(false);
      loadAppointments(statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update status.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Notes ──────────────────────────────────────────────────
  const openNotes = (appt) => {
    setSelected(appt);
    setNotes(appt.notes || '');
    setShowNotes(true);
  };

  const handleNotes = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await appointmentsApi.updateNotes(selected.id, notes);
      toast.success('Notes saved.');
      setShowNotes(false);
      loadAppointments(statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save notes.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Cancel ─────────────────────────────────────────────────
  const handleCancel = async (appt) => {
    if (!window.confirm(`Cancel appointment for ${appt.patient_name}?`)) return;
    try {
      await appointmentsApi.cancel(appt.id);
      toast.success('Appointment cancelled.');
      loadAppointments(statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to cancel appointment.');
    }
  };

  // ─── Render ───────────────────────────────────────────────
  return (
    <div className={styles.page}>

      {/* ── Header ─────────────────────────────────────── */}
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Appointments</h2>
          <p className={styles.sub}>
            {appointments.length} appointment{appointments.length !== 1 ? 's' : ''}
            {isDoctor ? ' — your schedule' : ''}
          </p>
        </div>
        {canBook && (
          <button className={styles.addBtn} onClick={() => {
            setForm(EMPTY_FORM); setFieldErrors({}); setFormError(''); setShowBook(true);
          }}>
            <Plus size={16} /> Book Appointment
          </button>
        )}
      </div>

      {/* ── Status filters ──────────────────────────────── */}
      <div className={styles.filters}>
        {['all', ...Object.keys(STATUS_CONFIG)].map(s => (
          <button
            key={s}
            className={`${styles.filterBtn} ${statusFilter === s ? styles.filterActive : ''}`}
            onClick={() => setStatusFilter(s)}
          >
            {s === 'all' ? 'All' : STATUS_CONFIG[s].label}
          </button>
        ))}
      </div>

      {/* ── Table ───────────────────────────────────────── */}
      <div className={styles.tableWrap}>
        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.spinner} />
            <span>Loading appointments...</span>
          </div>
        ) : appointments.length === 0 ? (
          <div className={styles.emptyState}>
            No appointments found{statusFilter !== 'all' ? ` with status "${STATUS_CONFIG[statusFilter]?.label}"` : ''}.
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Patient</th>
                {!isDoctor && <th>Doctor</th>}
                <th>Date & Time</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Reason</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map(appt => {
                const isTerminal    = TERMINAL_STATUSES.includes(appt.status);
                const isAssigned    = appt.doctor === user.id;
                const validNext     = VALID_TRANSITIONS[appt.status] || [];
                const canEdit       = canBook && !isTerminal &&
                  ['scheduled','confirmed'].includes(appt.status);
                const canCancelAppt = !isTerminal && (
                  canBook || (isDoctor && isAssigned)
                );

                return (
                  <tr key={appt.id} className={isTerminal ? styles.terminalRow : ''}>
                    <td>
                      <div className={styles.nameCell}>
                        <User size={14} className={styles.cellIcon} />
                        {appt.patient_name}
                      </div>
                    </td>
                    {!isDoctor && (
                      <td>
                        <div className={styles.nameCell}>
                          <Stethoscope size={14} className={styles.cellIcon} />
                          {appt.doctor_name}
                        </div>
                      </td>
                    )}
                    <td>
                      <div className={styles.dateCell}>
                        <span className={styles.dateMain}>
                          {new Date(appt.appointment_date).toLocaleDateString('en-KE', {
                            day: 'numeric', month: 'short', year: 'numeric'
                          })}
                        </span>
                        <span className={styles.dateTime}>
                          {new Date(appt.appointment_date).toLocaleTimeString('en-KE', {
                            hour: '2-digit', minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className={styles.durationCell}>
                        <Clock size={13} className={styles.cellIcon} />
                        {appt.duration_minutes} min
                      </div>
                    </td>
                    <td><StatusBadge status={appt.status} /></td>
                    <td className={styles.reasonCell}>
                      {appt.reason || '—'}
                    </td>
                    <td>
                      <div className={styles.actions}>
                        {/* View */}
                        <button
                          className={styles.actionBtn}
                          title="View Details"
                          onClick={() => { setSelected(appt); setShowDetail(true); }}
                        >
                          <Eye size={14} />
                        </button>

                        {/* Edit — admin/receptionist, non-terminal */}
                        {canEdit && (
                          <button className={styles.actionBtn} title="Edit" onClick={() => openEdit(appt)}>
                            <Pencil size={14} />
                          </button>
                        )}

                        {/* Notes — assigned doctor only */}
                        {isDoctor && isAssigned && !['cancelled','no_show'].includes(appt.status) && (
                          <button className={`${styles.actionBtn} ${styles.notesBtn}`} title="Notes" onClick={() => openNotes(appt)}>
                            <FileText size={14} />
                          </button>
                        )}

                        {/* Status transitions */}
                        {!isTerminal && validNext
                          .filter(s => canTriggerTransition(user, appt, s))
                          .map(s => (
                            <button
                              key={s}
                              className={`${styles.actionBtn} ${styles.statusBtn}`}
                              title={`Mark as ${STATUS_CONFIG[s]?.label}`}
                              onClick={() => openStatus(appt, s)}
                            >
                              {STATUS_CONFIG[s]?.label}
                            </button>
                          ))
                        }

                        {/* Cancel */}
                        {canCancelAppt && appt.status !== 'cancelled' && (
                          <button
                            className={`${styles.actionBtn} ${styles.danger}`}
                            title="Cancel Appointment"
                            onClick={() => handleCancel(appt)}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Book Modal ───────────────────────────────────── */}
      {showBook && (
        <Modal title="Book Appointment" onClose={() => setShowBook(false)} wide>
          <AppointmentForm
            form={form} setForm={setForm}
            fieldErrors={fieldErrors} formError={formError}
            submitting={submitting} onSubmit={handleBook}
            onCancel={() => setShowBook(false)}
            submitLabel="Book Appointment"
            patients={patients} doctors={doctors}
          />
        </Modal>
      )}

      {/* ── Edit Modal ───────────────────────────────────── */}
      {showEdit && selected && (
        <Modal title={`Edit — ${selected.patient_name}`} onClose={() => setShowEdit(false)} wide>
          <AppointmentForm
            form={form} setForm={setForm}
            fieldErrors={fieldErrors} formError={formError}
            submitting={submitting} onSubmit={handleEdit}
            onCancel={() => setShowEdit(false)}
            submitLabel="Save Changes"
            patients={patients} doctors={doctors}
          />
        </Modal>
      )}

      {/* ── Detail Modal ─────────────────────────────────── */}
      {showDetail && selected && (
        <Modal title="Appointment Details" onClose={() => setShowDetail(false)}>
          <div className={styles.detailGrid}>
            <DetailRow label="Patient"   value={selected.patient_name} />
            <DetailRow label="Doctor"    value={selected.doctor_name} />
            <DetailRow label="Date"      value={new Date(selected.appointment_date).toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
            <DetailRow label="Time"      value={new Date(selected.appointment_date).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })} />
            <DetailRow label="Duration"  value={`${selected.duration_minutes} minutes`} />
            <DetailRow label="Status"    value={<StatusBadge status={selected.status} />} />
            <DetailRow label="Reason"    value={selected.reason || '—'} fullWidth />
            {/* Notes visible to all but only doctor can see the edit button */}
            <div className={styles.notesSection}>
              <span className={styles.detailLabel}>Clinical Notes</span>
              <div className={styles.notesContent}>
                {selected.notes
                  ? <p className={styles.notesText}>{selected.notes}</p>
                  : <p className={styles.notesEmpty}>No notes recorded.</p>
                }
                {isDoctor && selected.doctor === user.id &&
                  !['cancelled','no_show'].includes(selected.status) && (
                  <button className={styles.editNotesBtn} onClick={() => {
                    setShowDetail(false); openNotes(selected);
                  }}>
                    {selected.notes ? 'Edit Notes' : 'Add Notes'}
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className={styles.detailFooter}>
            <button className={styles.cancelBtn} onClick={() => setShowDetail(false)}>Close</button>
          </div>
        </Modal>
      )}

      {/* ── Notes Modal ──────────────────────────────────── */}
      {showNotes && selected && (
        <Modal title={`Notes — ${selected.patient_name}`} onClose={() => setShowNotes(false)}>
          <form onSubmit={handleNotes} className={styles.form}>
            <Field label="Clinical Notes" hint="Only you can see and edit these notes">
              <textarea
                className={`form-input ${styles.notesTextarea}`}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Enter clinical observations, diagnosis, treatment plan..."
                rows={6}
              />
            </Field>
            <div className={styles.modalFooter}>
              <button type="button" className={styles.cancelBtn} onClick={() => setShowNotes(false)}>Cancel</button>
              <button type="submit" className={styles.submitBtn} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Notes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Status Confirm Modal ─────────────────────────── */}
      {showStatus && selected && pendingStatus && (
        <Modal title="Update Appointment Status" onClose={() => setShowStatus(false)}>
          <div className={styles.confirmBody}>
            <p>
              Mark appointment for <strong>{selected.patient_name}</strong> as{' '}
              <strong>{STATUS_CONFIG[pendingStatus]?.label}</strong>?
            </p>
            <div className={styles.confirmActions}>
              <button className={styles.cancelBtn} onClick={() => setShowStatus(false)}>Cancel</button>
              <button className={styles.submitBtn} onClick={handleStatusUpdate} disabled={submitting}>
                {submitting ? 'Updating...' : 'Confirm'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Appointment Form ─────────────────────────────────────────
function AppointmentForm({ form, setForm, fieldErrors, formError, submitting, onSubmit, onCancel, submitLabel, patients, doctors }) {
  const setField = (key, val) => setForm(p => ({ ...p, [key]: val }));

  return (
    <form onSubmit={onSubmit} className={styles.form}>
      {formError && <div className={styles.formError}>{formError}</div>}

      <div className={styles.row}>
        <Field label="Patient" required error={fieldErrors?.patient}>
          <select
            className={`form-input ${fieldErrors?.patient ? 'error' : ''}`}
            value={form.patient}
            onChange={e => setField('patient', e.target.value)}
          >
            <option value="">Select patient...</option>
            {patients.map(p => (
              <option key={p.id} value={p.id}>
                {p.full_name} — {p.national_id}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Doctor" required error={fieldErrors?.doctor}>
          <select
            className={`form-input ${fieldErrors?.doctor ? 'error' : ''}`}
            value={form.doctor}
            onChange={e => setField('doctor', e.target.value)}
          >
            <option value="">Select doctor...</option>
            {doctors.map(d => (
              <option key={d.id} value={d.id}>
                Dr. {d.first_name} {d.last_name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className={styles.row}>
        <Field label="Date & Time" required error={fieldErrors?.appointment_date}>
          <input
            type="datetime-local"
            className={`form-input ${fieldErrors?.appointment_date ? 'error' : ''}`}
            value={form.appointment_date}
            onChange={e => setField('appointment_date', e.target.value)}
          />
        </Field>

        <Field label="Duration" required error={fieldErrors?.duration_minutes}>
          <div className={styles.durationField}>
            <div className={styles.durationPresets}>
              {DURATION_PRESETS.map(d => (
                <button
                  key={d}
                  type="button"
                  className={`${styles.presetBtn} ${form.duration_minutes === d ? styles.presetActive : ''}`}
                  onClick={() => setField('duration_minutes', d)}
                >
                  {d}m
                </button>
              ))}
            </div>
            <input
              type="number"
              className={`form-input ${styles.durationInput}`}
              value={form.duration_minutes}
              min={10} max={480}
              onChange={e => setField('duration_minutes', parseInt(e.target.value) || 30)}
              placeholder="Custom"
            />
          </div>
        </Field>
      </div>

      <Field label="Reason" hint="Optional">
        <textarea
          className="form-input"
          value={form.reason}
          onChange={e => setField('reason', e.target.value)}
          placeholder="Reason for visit..."
          rows={2}
          style={{ resize: 'vertical' }}
        />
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

// ─── Detail Row ───────────────────────────────────────────────
function DetailRow({ label, value, fullWidth }) {
  return (
    <div className={`${styles.detailRow} ${fullWidth ? styles.fullWidth : ''}`}>
      <span className={styles.detailLabel}>{label}</span>
      <span className={styles.detailValue}>{value}</span>
    </div>
  );
}