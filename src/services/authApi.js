import api from './api';

export function registerPatient(body) {
  return api.post('/auth/register/patient', body);
}

export function registerDoctor(body) {
  return api.post('/auth/register/doctor', body);
}

export function login(body) {
  return api.post('/auth/login', body);
}

export function fetchMe() {
  return api.get('/auth/me');
}
