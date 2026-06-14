const API_BASE = '/api/v1';

function getHeaders() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function getOrgId() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  return user.orgId || '';
}

async function request(method, path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: getHeaders(),
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  login: (body) => request('POST', '/auth/login', body),
  register: (body) => request('POST', '/auth/register', body),

  getTasks: (query = '') => request('GET', `/orgs/${getOrgId()}/tasks${query}`),
  getTask: (id) => request('GET', `/orgs/${getOrgId()}/tasks/${id}`),
  createTask: (body) => request('POST', `/orgs/${getOrgId()}/tasks`, body),
  updateTask: (id, body) => request('PUT', `/orgs/${getOrgId()}/tasks/${id}`, body),
  deleteTask: (id) => request('DELETE', `/orgs/${getOrgId()}/tasks/${id}`),

  getDashboard: () => request('GET', `/orgs/${getOrgId()}/dashboard/stats`),
  getAuditLogs: (query = '') => request('GET', `/orgs/${getOrgId()}/audit-logs${query}`),
  getUsers: () => request('GET', `/orgs/${getOrgId()}/users`),
  updateUserRole: (id, role) => request('PUT', `/orgs/${getOrgId()}/users/${id}/role`, { role }),

  getTaskActivity: (taskId) => request('GET', `/orgs/${getOrgId()}/tasks/${taskId}/activity`),
  getTaskEntries: (taskId) => request('GET', `/orgs/${getOrgId()}/tasks/${taskId}/comments`),
  addTaskEntry: (taskId, body) => request('POST', `/orgs/${getOrgId()}/tasks/${taskId}/comments`, body),

  getTemplates: () => request('GET', `/orgs/${getOrgId()}/task-templates`),
  getTemplate: (id) => request('GET', `/orgs/${getOrgId()}/task-templates/${id}`),
  createTemplate: (body) => request('POST', `/orgs/${getOrgId()}/task-templates`, body),
  updateTemplate: (id, body) => request('PUT', `/orgs/${getOrgId()}/task-templates/${id}`, body),
  deleteTemplate: (id) => request('DELETE', `/orgs/${getOrgId()}/task-templates/${id}`),

  getNotifications: (query = '') => request('GET', `/orgs/${getOrgId()}/notifications${query}`),
  markNotificationRead: (id) => request('PUT', `/orgs/${getOrgId()}/notifications/${id}/read`),
  markAllNotificationsRead: () => request('PUT', `/orgs/${getOrgId()}/notifications/read-all`),
  deleteNotification: (id) => request('DELETE', `/orgs/${getOrgId()}/notifications/${id}`),

  getReportSummary: () => request('GET', `/orgs/${getOrgId()}/reports/summary`),
  getReportCompletion: (days = 30) => request('GET', `/orgs/${getOrgId()}/reports/completion?days=${days}`),
  getReportOverdue: () => request('GET', `/orgs/${getOrgId()}/reports/overdue`),
  exportReport: (type) => request('POST', `/orgs/${getOrgId()}/reports/export`, { type }),
};
