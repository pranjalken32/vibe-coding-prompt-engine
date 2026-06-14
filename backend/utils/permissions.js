const ROLE_PERMISSIONS = {
  admin: {
    tasks: ['create', 'read', 'update', 'delete', 'assign'],
    users: ['create', 'read', 'update', 'delete', 'changeRole'],
    auditLogs: ['read'],
    dashboard: ['read'],
    organization: ['read', 'update'],
    reports: ['create', 'read'],
    taskTemplates: ['create', 'read', 'update', 'delete'],
    notifications: ['read', 'update', 'delete'],
    comments: ['create', 'read', 'update', 'delete'],
  },
  manager: {
    tasks: ['create', 'read', 'update', 'assign'],
    users: ['read'],
    auditLogs: ['read'],
    dashboard: ['read'],
    reports: ['read'],
    taskTemplates: ['create', 'read', 'update'],
    notifications: ['read', 'update', 'delete'],
    comments: ['create', 'read', 'update'],
  },
  member: {
    tasks: ['create', 'read', 'update'],
    users: ['read'],
    dashboard: ['read'],
    reports: ['read'],
    taskTemplates: ['read'],
    notifications: ['read', 'update', 'delete'],
    comments: ['create', 'read', 'update'],
  },
};

function getPermissions(role) {
  return ROLE_PERMISSIONS[role] || {};
}

module.exports = { getPermissions, ROLE_PERMISSIONS };
