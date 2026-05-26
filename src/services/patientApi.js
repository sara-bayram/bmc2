import api from './api';

export const patientApi = {
  specialties: () => api.get('/patient/specialties'),
  doctors: () => api.get('/patient/doctors'),
  doctorProfile: (id) => api.get(`/patient/doctors/${id}`),
  doctorAvailability: (id, params) => api.get(`/patient/doctors/${id}/availability`, { params }),
  updateProfile: (body) => api.put('/patient/profile', body),

  bookAppointment: (body) => api.post('/patient/appointments', body),
  appointments: () => api.get('/patient/appointments'),

  reports: () => api.get('/patient/reports'),
  downloadReportPdf: (id) =>
    api.get(`/patient/reports/${id}/pdf`, { responseType: 'blob' }),

  prescriptions: () => api.get('/patient/prescriptions'),
  downloadPrescriptionPdf: (id) =>
    api.get(`/patient/prescriptions/${id}/pdf`, { responseType: 'blob' }),
};
