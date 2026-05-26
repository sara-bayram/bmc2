import axios from 'axios';

const baseURL = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bmc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      const reqUrl = err.config?.url || '';
      const isAuthAttempt =
        reqUrl.includes('/auth/login') || reqUrl.includes('/auth/register') || reqUrl.includes('/auth/register/');
      if (!isAuthAttempt) {
        const reqPath = err.config?.url || '';
        const isPublic = reqPath.includes('/public/');
        if (!isPublic) {
          localStorage.removeItem('bmc_token');
          localStorage.removeItem('bmc_role');
          const p = window.location.pathname;
          if (!p.startsWith('/login') && !p.startsWith('/register')) {
            window.location.href = '/login';
          }
        }
      }
    }
    return Promise.reject(err);
  }
);

export default api;
