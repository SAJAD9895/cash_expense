const TOKEN_KEY = 'ff_token';

// In dev, leave empty so Vite's proxy forwards /api/* to http://localhost:4000.
// In prod, set VITE_API_URL (e.g. https://your-app.onrender.com) in your Netlify env.
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function apiUrl(path) {
  return `${API_BASE}${path.startsWith('/api') ? path : `/api${path}`}`;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(t) {
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, { method = 'GET', body, raw } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(apiUrl(path), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (raw) return res;
  if (!res.ok) {
    let msg = 'Request failed';
    try {
      const j = await res.json();
      msg = j.error || msg;
    } catch {}
    if (res.status === 401) {
      setToken(null);
      if (!location.pathname.startsWith('/login') && !location.pathname.startsWith('/signup')) {
        location.href = '/login';
      }
    }
    throw new Error(msg);
  }
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json') ? res.json() : res.text();
}

export const api = {
  // auth
  signup: (body) => request('/auth/signup', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),
  updateMe: (body) => request('/auth/me', { method: 'PATCH', body }),
  changePassword: (body) => request('/auth/change-password', { method: 'POST', body }),
  forgotPassword: (body) => request('/auth/forgot-password', { method: 'POST', body }),
  // income
  income: {
    list: (month) => request(`/income${month ? `?month=${month}` : ''}`),
    create: (body) => request('/income', { method: 'POST', body }),
    update: (id, body) => request(`/income/${id}`, { method: 'PUT', body }),
    remove: (id) => request(`/income/${id}`, { method: 'DELETE' }),
  },
  // fixed
  fixed: {
    list: () => request('/fixed-expenses'),
    create: (body) => request('/fixed-expenses', { method: 'POST', body }),
    update: (id, body) => request(`/fixed-expenses/${id}`, { method: 'PUT', body }),
    remove: (id) => request(`/fixed-expenses/${id}`, { method: 'DELETE' }),
  },
  // daily
  daily: {
    list: (params = {}) => {
      const q = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v != null && v !== '')
      ).toString();
      return request(`/daily-expenses${q ? `?${q}` : ''}`);
    },
    create: (body) => request('/daily-expenses', { method: 'POST', body }),
    update: (id, body) => request(`/daily-expenses/${id}`, { method: 'PUT', body }),
    remove: (id) => request(`/daily-expenses/${id}`, { method: 'DELETE' }),
  },
  // budget
  budget: {
    get: () => request('/budget'),
    update: (body) => request('/budget', { method: 'PUT', body }),
  },
  // savings
  savings: {
    list: () => request('/savings'),
    create: (body) => request('/savings', { method: 'POST', body }),
    update: (id, body) => request(`/savings/${id}`, { method: 'PUT', body }),
    remove: (id) => request(`/savings/${id}`, { method: 'DELETE' }),
  },
  // reports
  reports: {
    summary: (month) => request(`/reports/summary${month ? `?month=${month}` : ''}`),
    exportCsvUrl: (month) => apiUrl(`/reports/export.csv${month ? `?month=${month}` : ''}`),
  },
  // notifications
  notifications: {
    list: () => request('/notifications'),
  },
  // ai
  ai: {
    ask: (question) => request('/ai/ask', { method: 'POST', body: { question } }),
  },
};

export async function downloadCsv(month) {
  const res = await fetch(api.reports.exportCsvUrl(month), {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `report-${month}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
