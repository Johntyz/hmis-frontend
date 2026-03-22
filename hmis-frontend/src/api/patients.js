import api from './client';

const PATIENTS_BASE = 'http://localhost:8000/api';

export const patientsApi = {
  list:    (query = '') =>
    query
      ? api.get(`${PATIENTS_BASE}/patients/?q=${encodeURIComponent(query)}`)
      : api.get(`${PATIENTS_BASE}/patients/`),

  getById: (id)       => api.get(`${PATIENTS_BASE}/patients/${id}/`),
  create:  (data)     => api.post(`${PATIENTS_BASE}/patients/`, data),
  update:  (id, data) => api.patch(`${PATIENTS_BASE}/patients/${id}/`, data),
  delete:  (id)       => api.delete(`${PATIENTS_BASE}/patients/${id}/`),
};