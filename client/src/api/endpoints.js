import { apiRequest } from './client.js';

export const authApi = {
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  me: () => apiRequest('/auth/me'),
};

export const departmentsApi = {
  list: () => apiRequest('/departments'),
  listStaff: (departmentId = '') =>
    apiRequest(`/departments/staff${departmentId ? `?departmentId=${encodeURIComponent(departmentId)}` : ''}`),
  constants: () => apiRequest('/meta/constants'),
};

export const complaintsApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.set(key, String(val));
      }
    });
    const qs = query.toString();
    return apiRequest(`/complaints${qs ? `?${qs}` : ''}`);
  },
  getById: (id) => apiRequest(`/complaints/${encodeURIComponent(id)}`),
  create: (formData) =>
    apiRequest('/complaints', { method: 'POST', body: formData, isFormData: true }),
  triage: (id, payload) =>
    apiRequest(`/complaints/${encodeURIComponent(id)}/triage`, {
      method: 'PATCH',
      body: payload,
    }),
  retryAi: (id) =>
    apiRequest(`/complaints/${encodeURIComponent(id)}/retry-ai`, { method: 'POST' }),
  updateStatus: (id, payload) =>
    apiRequest(`/complaints/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: payload,
    }),
  reopen: (id, payload) =>
    apiRequest(`/complaints/${encodeURIComponent(id)}/reopen`, {
      method: 'POST',
      body: payload,
    }),
};

export const analyticsApi = {
  overview: () => apiRequest('/analytics/overview'),
  aiFeedback: () => apiRequest('/analytics/ai-feedback'),
};
