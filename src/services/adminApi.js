import api from './api';

export const adminApi = {
  pendingDoctors: () => api.get('/admin/doctors/pending'),
  approveDoctor: (id, body) => api.patch(`/admin/doctors/${id}/approve`, body ?? {}),
  rejectDoctor: (id) => api.patch(`/admin/doctors/${id}/reject`),
  setDoctorFeatured: (id, is_featured) => api.patch(`/admin/doctors/${id}/featured`, { is_featured }),
  createDoctor: (body) => api.post('/admin/doctors', body),
  updateDoctor: (id, body) => api.patch(`/admin/doctors/${id}`, body),
  deleteDoctor: (id) => api.delete(`/admin/doctors/${id}`),
  createPatient: (body) => api.post('/admin/patients', body),
  updatePatient: (id, body) => api.patch(`/admin/patients/${id}`, body),
  deletePatient: (id) => api.delete(`/admin/patients/${id}`),
  users: () => api.get('/admin/users'),
  setUserActive: (type, id, is_active) => api.patch(`/admin/users/${type}/${id}/active`, { is_active }),
  stats: () => api.get('/admin/stats'),
  activity: () => api.get('/admin/activity'),
  calendar: (year, month) => api.get('/admin/calendar', { params: { year, month } }),
  backup: () => api.post('/admin/backup'),
  restore: (body) => api.post('/admin/restore', body),
  siteContent: () => api.get('/admin/site-content'),
  putSiteContent: (content) => api.put('/admin/site-content', { content }),
  uploadHeroImage: (formData, slideIndex) =>
    api.post(`/admin/site-content/hero-image/${slideIndex}`, formData),
};
