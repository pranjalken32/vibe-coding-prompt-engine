const ROLE_PERMISSIONS = {
  admin: {
    tasks: ['create', 'read', 'update', 'delete', 'assign'],
    users: ['create', 'read', 'update', 'delete', 'changeRole'],
    auditLogs: ['read'],
    dashboard: ['read'],
    organization: ['read', 'update'],
    comments: ['create', 'read', 'update', 'delete'],
    notifications: ['read', 'update', 'delete'],
  },
  manager: {
    tasks: ['create', 'read', 'update', 'assign'],
    users: ['read'],
    auditLogs: ['read'],
    dashboard: ['read'],
    comments: ['create', 'read', 'update'],
    notifications: ['read', 'update', 'delete'],
  },
  member: {
    tasks: ['create', 'read', 'update'],
    users: ['read'],
    dashboard: ['read'],
    comments: ['create', 'read', 'update'],
    notifications: ['read', 'update'],
  },
};

function getPermissions(role) {
  return ROLE_PERMISSIONS[role] || {};
}

module.exports = { getPermissions, ROLE_PERMISSIONS };
