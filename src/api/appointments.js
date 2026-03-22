import api from './client';

const BASE = 'http://localhost:8000/api';

export const appointmentsApi = {
  list:         (params = {}) => {
    const query = new URLSearchParams();
    if (params.status)  query.append('status',  params.status);
    if (params.patient) query.append('patient', params.patient);
    const qs = query.toString();
    return api.get(`${BASE}/appointments/${qs ? `?${qs}` : ''}`);
  },

  getById:      (id)         => api.get(`${BASE}/appointments/${id}/`),
  create:       (data)       => api.post(`${BASE}/appointments/`, data),
  update:       (id, data)   => api.patch(`${BASE}/appointments/${id}/`, data),
  updateStatus: (id, status) => api.patch(`${BASE}/appointments/${id}/status/`, { status }),
  updateNotes:  (id, notes)  => api.patch(`${BASE}/appointments/${id}/notes/`, { notes }),
  cancel:       (id)         => api.delete(`${BASE}/appointments/${id}/`),
};