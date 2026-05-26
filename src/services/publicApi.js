import api from './api';

export const publicApi = {
  siteContent: () => api.get('/public/site-content'),
};
