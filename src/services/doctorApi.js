import api from './api';

export const doctorApi = {
  profile: () => api.get('/doctor/profile'),
  updateProfile: (body) => api.put('/doctor/profile', body),
  uploadProfileImage: (formData) =>
    api.post('/doctor/profile/image', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),

  schedules: () => api.get('/doctor/schedules'),
  createSchedule: (body) => api.post('/doctor/schedules', body),
  previewSchedule: (body) => api.post('/doctor/schedules/preview', body),
  generateSchedules: (body) => api.post('/doctor/schedules/generate', body),
  updateSchedule: (id, body) => api.put(`/doctor/schedules/${id}`, body),
  deleteSchedule: (id) => api.delete(`/doctor/schedules/${id}`),

  appointments: (status) => api.get('/doctor/appointments', { params: status ? { status } : {} }),
  calendar: (year, month) => api.get('/doctor/calendar', { params: { year, month } }),
  setAppointmentStatus: (id, status) => api.patch(`/doctor/appointments/${id}/status`, { status }),

  visitedPatients: () => api.get('/doctor/patients/visited'),
  patientHistory: (patientId) => api.get(`/doctor/patients/${patientId}/history`),

  createReport: (body) => api.post('/doctor/reports', body),
  reports: () => api.get('/doctor/reports'),

  createPrescription: (body) => api.post('/doctor/prescriptions', body),

  research: () => api.get('/doctor/research'),
  createResearch: (formData) =>
    api.post('/doctor/research', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateResearch: (id, formData) =>
    api.put(`/doctor/research/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteResearch: (id) => api.delete(`/doctor/research/${id}`),
};
