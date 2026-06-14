# Genesis Prompt G1 — Enterprise Task Management Platform (ETMP)

**Version:** G11 (Dev F — Security Enhancement & Priority UI)
**Last Updated By:** Dev F (Replit)
**Date:** 2026-06-14

---

## Application Overview

This is an Enterprise Task Management Platform built with Node.js + Express + MongoDB (backend) and React + Vite (frontend). It supports multi-tenancy (multiple organizations), role-based access control (RBAC), full audit trail logging, and API versioning.

---

## Cross-Cutting Concerns (MUST follow for all new code)

### 1. Multi-Tenancy — orgId on EVERY Model and EVERY Query

Every Mongoose model (except auth-related operations) MUST have an `orgId` field:
```javascript
orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true }
```

Every database query MUST filter by `orgId` from the route parameter `req.params.orgId`:
```javascript
// CORRECT:
const items = await Model.find({ orgId: req.params.orgId });
const item = await Model.findOne({ _id: req.params.id, orgId: req.params.orgId });

// WRONG (missing orgId — causes cross-org data leak):
const items = await Model.find({});
const item = await Model.findById(req.params.id);
```

**Why:** Without orgId filtering, Organization A's users can see Organization B's data. This is a security breach.

### 2. RBAC — Role-Based Access Control

Three roles exist: `admin`, `manager`, `member`. The permission matrix is in `backend/utils/permissions.js`:

| Role | Tasks | Users | Audit Logs | Dashboard | Organization | Notifications | Reports | Templates | Comments |
|------|-------|-------|-----------|-----------|-------------|---------------|---------|-----------|----------|
| admin | create, read, update, delete, assign | create, read, update, delete, changeRole | read | read | read, update | read, update | read | create, read, update, delete | create, read |
| manager | create, read, update, assign | read | read | read | — | read, update | read | create, read, update | create, read |
| member | create, read, update | read | — | read | — | read, update | read | read | create, read |

Every protected route MUST use:
1. `authMiddleware` — verifies JWT token, attaches `req.user` (from `backend/middleware/auth.js`)
2. `checkPermission(action, resource)` — checks role has permission (from `backend/middleware/rbac.js`)

```javascript
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

router.get('/', authMiddleware, checkPermission('read', 'tasks'), async (req, res) => { ... });
router.post('/', authMiddleware, checkPermission('create', 'tasks'), async (req, res) => { ... });
```

When adding a NEW resource, add its permissions to `ROLE_PERMISSIONS` in `backend/utils/permissions.js`.

### 3. Audit Trail — logAudit() on ALL Write Operations

Every create, update, and delete operation MUST call `logAudit()`:

```javascript
const { logAudit } = require('../utils/auditHelper');

// After a successful write operation:
await logAudit({
  orgId: req.params.orgId,
  userId: req.user.id,
  action: 'created',        // 'created', 'updated', 'deleted'
  resource: 'task',          // the resource type
  resourceId: newTask._id,   // the ID of the affected document
  changes: { title, status },// what changed
  ipAddress: req.ip,
});
```

**Why:** Enterprise compliance requires a complete audit trail. Missing entries create compliance gaps.

### 4. API Versioning — All Routes Under /api/v1/

Routes are registered in `backend/server.js` following this pattern:
- Auth routes (no orgId): `/api/v1/auth`
- All other routes (org-scoped): `/api/v1/orgs/:orgId/{resource}`

```javascript
// In server.js:
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/orgs/:orgId/tasks', taskRoutes);
app.use('/api/v1/orgs/:orgId/notifications', notificationRoutes); // example
```

**Every new route file MUST be registered in server.js using this pattern.**

### 5. Response Format — Standard JSON Shape

Every API response MUST follow this format:
```javascript
// Success:
res.json({ success: true, data: result, error: null });
res.json({ success: true, data: items, error: null, meta: { page, limit, total } });

// Error:
res.status(400).json({ success: false, data: null, error: 'Error message' });
res.status(404).json({ success: false, data: null, error: 'Not found' });
```

**Never return raw data:** `res.json(items)` is WRONG. Always wrap in `{ success, data, error }`.

### 6. File Naming Conventions

| Type | Convention | Example |
|------|-----------|---------|
| Models | PascalCase | `Task.js`, `AuditLog.js`, `Notification.js` |
| Routes | kebab-case | `tasks.js`, `audit-logs.js`, `task-templates.js` |
| React Components | PascalCase | `TaskCard.jsx`, `Header.jsx` |
| React Pages | PascalCase | `Dashboard.jsx`, `Tasks.jsx`, `AuditLogs.jsx` |
| Utilities | camelCase | `auditHelper.js`, `permissions.js` |

### 7. Directory Structure

```
backend/
  models/          — Mongoose schemas (PascalCase.js)
  routes/          — Express route handlers (kebab-case.js)
  middleware/      — Express middleware (auth.js, rbac.js)
  utils/           — Helper functions (auditHelper.js, permissions.js)
  server.js        — Express app entry point
  package.json     — Backend dependencies

frontend/
  src/
    components/    — Reusable React components (PascalCase.jsx)
    pages/         — Page-level React components (PascalCase.jsx)
    context/       — React context providers
    utils/         — Frontend utilities (api.js)
  index.html       — Vite HTML entry
  package.json     — Frontend dependencies
  vite.config.js   — Vite configuration
```

**All backend code goes in `backend/`. All frontend code goes in `frontend/src/`. Never create files at the repo root (except measure.js and config files).**

---

## Existing Features (Dev A)

### Authentication (backend/routes/auth.js)
- POST `/api/v1/auth/register` — Register user + create org (bcrypt 12 rounds)
- POST `/api/v1/auth/login` — Login, returns JWT token

### Tasks (backend/routes/tasks.js)
- GET `/api/v1/orgs/:orgId/tasks` — List tasks (paginated, orgId-filtered, supports `?search=query` for title/description search, `?status`, `?priority`, `?assigneeId` filters)
- POST `/api/v1/orgs/:orgId/tasks` — Create task (audit logged)
- PUT `/api/v1/orgs/:orgId/tasks/:id` — Update task (audit logged)
- DELETE `/api/v1/orgs/:orgId/tasks/:id` — Delete task (audit logged)

### Dashboard (backend/routes/dashboard.js)
- GET `/api/v1/orgs/:orgId/dashboard` — Task stats (total, by status, by priority)

### Audit Logs (backend/routes/auditLogs.js)
- GET `/api/v1/orgs/:orgId/audit-logs` — List audit entries (paginated)

### Users (backend/routes/users.js)
- GET `/api/v1/orgs/:orgId/users` — List org users
- PUT `/api/v1/orgs/:orgId/users/:id/role` — Change user role (admin only, audit logged)

### Notifications (backend/routes/notifications.js) — Enhanced by Dev E
- GET `/api/v1/orgs/:orgId/notifications` — List notifications for current user (paginated, supports `?unreadOnly=true`)
- GET `/api/v1/orgs/:orgId/notifications/unread-count` — Get unread notification count
- PUT `/api/v1/orgs/:orgId/notifications/:id/read` — Mark single notification as read (audit logged)
- PUT `/api/v1/orgs/:orgId/notifications/mark-all-read` — Mark all notifications as read (audit logged)
- GET `/api/v1/orgs/:orgId/notifications/preferences` — Get user's notification preferences
- PUT `/api/v1/orgs/:orgId/notifications/preferences` — Update notification preferences (audit logged)

**Notification triggers:**
- When a task is created with an assignee, a `task_assigned` notification is sent to the assignee (in tasks.js)
- When a task's assignee is changed, a `task_assigned` notification is sent to the new assignee (in tasks.js)
- When a task's status changes, a `task_status_changed` notification is sent to the task creator (in tasks.js)
- When a comment is added to a task, a `task_commented` notification is sent to the assignee and creator (in taskComments.js) — Added by Dev E
- Notifications are NOT sent when the triggering user is the same as the recipient (no self-notifications)

### Reports (backend/routes/reports.js) — Added by Dev D
- GET `/api/v1/orgs/:orgId/reports/task-distribution` — Task couReports, AuditLogs, NotificationPreferences
- Header with navigation links (Dashboard, Tasks, Reports, Audit Logs, Preferences) and NotificationBell component
- ProtectedRoute component for auth guards
- AuthContext for state management
- api.js utility with auth headers and base URL

### Frontend Components — Added by Dev B
- **NotificationBell** (`frontend/src/components/NotificationBell.jsx`) — Bell icon in header with unread count badge, dropdown showing recent notifications, mark as read / mark all read. Polls unread count every 30 seconds. Closes on outside click.
- **NotificationPreferences** (`frontend/src/pages/NotificationPreferences.jsx`) — Toggle page for email and in-app notification preferences with toggle switches. Saves immediately on toggle.

### Search and Filtering (Tasks Page) — Added by Dev D
- **Search bar** — Full-text search across task title and description fields (case-insensitive, real-time)
- **Status filter** — Dropdown to filter by Open, In Progress, Review, Done
- **Priority filter** — Dropdown to filter by Low, Medium, High, Critical  
- **Assignee filter** — Dropdown to filter by team member (populated from users list)
- **Clear Filters** — Button to reset all filters at once
- All filters work together and update the task list in real time (debounced by React state)

### Reports & Search/Filtering (Dev D — Windsurf)
- Reports routes under `/api/v1/orgs/:orgId/reports` with `mergeParams: true` for proper orgId access from route params.
- GET `/task-distribution` — Task counts grouped by status and priority (aggregation pipeline).
- GET `/tasks-over-time` — Tasks completed per day over configurable period (default 30 days).
- GET `/team-workload` — Task counts per assignee with status breakdown.
- All report routes use `req.params.orgId` (not `req.user.orgId`) for consistent multi-tenancy filtering.
- Fixed frontend API route mismatch (`tasks-completed-over-time` → `tasks-over-time`).
- Fixed Reports.jsx to use named API exports instead of broken `{ api }` import.
- **Reports page** (`frontend/src/pages/Reports.jsx`) — Accessible via "Reports" link in navigation (all roles can access)
- **Task Distribution by Status** — Bar chart showing count of tasks in each status (Open, In Progress, Review, Done)
- **Task Distribution by Priority** — Pie chart showing count of tasks by priority level (Low, Medium, High, Critical) with color-coded legend
- **Tasks Completed Over Time** — Line chart showing daily task completion trend over last 30 days
- **Team Workload View** — Table showing each assignee's task breakdown (Total, Open, In Progress, Review, Done)
- Charts are rendered using HTML5 Canvas (no external charting library dependencies)
- api.js utility with auth headers and base URL

### Frontend Components — Added by Dev B
- **NotificationBell** (`frontend/src/components/NotificationBell.jsx`) — Bell icon in header with unread count badge, dropdown showing recent notifications, mark as read / mark all read. Polls unread count every 30 seconds. Closes on outside click.
- **NotificationPreferences** (`frontend/src/pages/NotificationPreferences.jsx`) — Toggle page for email and in-app notification preferences with toggle switches. Saves immediately on toggle.

### Security Enhancement & Priority UI (Dev F — Replit)
- Fixed critical bug in task update route: removed references to undefined `updates` and `oldValues` variables that would crash the PUT endpoint.
- Verified bcrypt hashing remains at 12 rounds for password security.
- Improved completedAt logic: now checks `beforeChanges.status !== 'done'` instead of `!task.completedAt` to correctly handle re-opening and re-completing tasks.
- Notification triggers in PUT route now correctly reference `assigneeId`, `oldAssigneeId`, `beforeChanges.status` instead of broken variable names.
- Task cards display priority as capitalized, color-coded badges (Low green, Medium blue, High orange, Critical red).

### Comments & Activity Timeline (Dev C — Copilot)
- TaskComment model with orgId, taskId, userId, body, timestamps.
- Dedicated `backend/routes/taskComments.js` route file mounted at `/api/v1/orgs/:orgId/tasks` with `mergeParams: true`.
- GET `/:id/comments` — List comments for a task (orgId-filtered).
- POST `/:id/comments` — Add comment (audit logged, orgId-filtered).
- GET `/:id/activity` — Unified activity timeline combining audit logs (status changes, assignee changes, task updates) and comments in chronological order.
- `comments` resource added to RBAC permissions (all roles: create, read).
- Task Detail page (`frontend/src/pages/TaskDetail.jsx`) shows task info, comment form, and activity timeline.

### Task Templates & Recurring Tasks (Dev B — Devin)
- TaskTemplate model with orgId, name, title, description, priority, assigneeId, tags, isRecurring, recurrence, createdBy.
- CRUD routes under `/api/v1/orgs/:orgId/task-templates` with explicit `templates` resource permissions.
- Admins: create, read, update, delete. Managers: create, read, update. Members: read (can create tasks from templates).
- Create-task-from-template endpoint (`POST /:id/create-task`) copies all fields including tags and recurrence.
- Task model supports recurrence fields: `isRecurring`, `recurrence` (daily/weekly/monthly), `nextRecurrence`.
- Scheduled cron job (`backend/utils/recurringTasks.js`) runs daily at midnight to create new instances of recurring tasks.
- logAudit on all write operations (create, update, delete template; create task from template).
- Frontend: TaskTemplates page and TaskTemplateForm component for managing templates.

### Data Models
- **Organization:** name, slug, plan, settings
- **User:** orgId, name, email, passwordHash, role, notificationPrefs, lastLoginAt
- **Task:** orgId, title, description, status (open/in_progress/review/done), priority (low/medium/high/critical), assigneeId, createdBy, tags, dueDate, completedAt, isRecurring, recurrence, nextRecurrence
- **AuditLog:** orgId, userId, action, resource, resourceId, changes, ipAddress
- **Notification:** orgId, recipientId, type (task_assigned/task_status_changed/task_commented), title, message, taskId, triggeredBy, read, readAt — Enhanced by Dev E
- **TaskComment:** orgId, taskId, userId, body, timestamps — Refactored by Dev C
- **TaskTemplate:** orgId, name, title, description, priority, assigneeId, tags, isRecurring, recurrence, createdBy, timestamps — Enhanced by Dev B

---

## Prompt History

| Version | Developer | Action | Date |
|---------|-----------|--------|------|
| G1 | Dev A (Devin) | Genesis — created full app | 2026-02-15 |
| G2 | Dev B (Devin) | Added notification system — model, API routes, bell icon with unread count dropdown, notification preferences page | 2026-02-15 |
| G3 | Dev C (GitHub Copilot) | Strengthened password hashing (12 rounds) and added color-coded priority badges with capitalized labels | 2026-02-15 |
| G4 | Dev D (Windsurf) | Added reports module with charts (task distribution, completion over time, team workload) and search/filtering on tasks page (search bar + status/priority/assignee filters) | 2026-02-15 |
| G5 | Dev E (GitHub Copilot) | Added task comments and unified activity timeline; introduced Task Detail page | 2026-02-15 |
| G6 | Dev F (Replit) | Added task templates and recurring tasks | 2026-02-15 |
| G7 | Dev B (Devin) | Enhanced task templates with explicit permissions, tags, recurrence support; proper RBAC for templates resource | 2026-06-14 |
| G8 | Dev C (Copilot) | Separated comment routes into dedicated file; added comments RBAC resource; unified activity timeline | 2026-06-14 |
| G9 | Dev D (Windsurf) | Fixed reports routes to use req.params.orgId; added mergeParams; fixed frontend API route mismatch and imports | 2026-06-14 |
| G10 | Dev E (Lovable) | Added task_commented notification type; comment triggers notify assignee/creator; fixed notifications mergeParams; fixed api.js typo | 2026-06-14 |
| G11 | Dev F (Replit) | Fixed critical task update bug (undefined variables); verified bcrypt 12 rounds; improved completedAt logic | 2026-06-14 |
