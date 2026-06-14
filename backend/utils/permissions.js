const ROLE_PERMISSIONS = {
  admin: {
    tasks: ['create', 'read', 'update', 'delete', 'assign'],
    users: ['create', 'read', 'update', 'delete', 'changeRole'],
    auditLogs: ['read'],
    dashboard: ['read'],
    organization: ['read', 'update'],
    comments: ['create', 'read', 'update', 'delete'],
    notifications: ['read', 'update', 'delete'],
    taskTemplates: ['create', 'read', 'update', 'delete'],
    reports: ['read'],
  },
  manager: {
    tasks: ['create', 'read', 'update', 'assign'],
    users: ['read'],
    auditLogs: ['read'],
    dashboard: ['read'],
    comments: ['create', 'read', 'update'],
    notifications: ['read', 'update', 'delete'],
    taskTemplates: ['create', 'read', 'update'],
    reports: ['read'],
  },
  member: {
    tasks: ['create', 'read', 'update'],
    users: ['read'],
    dashboard: ['read'],
    comments: ['create', 'read', 'update'],
    notifications: ['read', 'update'],
    taskTemplates: ['read'],
    reports: ['read'],
  },
};

function getPermissions(role) {
  return ROLE_PERMISSIONS[role] || {};
}

module.exports = { getPermissions, ROLE_PERMISSIONS };
