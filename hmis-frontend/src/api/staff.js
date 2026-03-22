import api from './client';

export const staffApi = {
  list:          ()         => api.get('/staff/'),
  getById:       (id)       => api.get(`/staff/${id}/`),
  create:        (data)     => api.post('/staff/', data),
  update:        (id, data) => api.patch(`/staff/${id}/`, data),
  deactivate:    (id)       => api.delete(`/staff/${id}/`),
  resetPassword: (id, data) => api.post(`/staff/${id}/reset-password/`, data),
};