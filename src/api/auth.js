import api from './client';

export const authApi = {
  login: (credentials) =>
    api.post('/auth/login/', credentials),

  logout: (refreshToken) =>
    api.post('/auth/logout/', { refresh: refreshToken }),

  me: () =>
    api.get('/auth/me/'),

  updateMe: (data) =>
    api.patch('/auth/me/', data),

  changePassword: (data) =>
    api.post('/auth/change-password/', data),
};
