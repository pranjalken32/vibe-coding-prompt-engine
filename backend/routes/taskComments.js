const express = require('express');
const Task = require('../models/Task');
const TaskComment = require('../models/TaskComment');
const AuditLog = require('../models/AuditLog');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);

function formatUser(userDoc) {
  if (!userDoc) return null;
  return { id: userDoc._id, name: userDoc.name, email: userDoc.email };
}

function toActivityItem({ type, at, actor, message, meta }) {
  return {
    type,
    at,
    actor,
    message,
    meta: meta || null,
  };
}

function safeStatusLabel(status) {
  const labels = {
    open: 'Open',
    in_progress: 'In Progress',
    review: 'Review',
    done: 'Done',
  };
  return labels[status] || status;
}

// GET /api/v1/orgs/:orgId/tasks/:id/comments — List comments for a task
router.get('/:id/comments', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const taskId = req.params.id;

    const task = await Task.findOne({ _id: taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const comments = await TaskComment.find({ orgId, taskId })
      .populate('userId', 'name email')
      .sort({ createdAt: 1 });

    res.json({ success: true, data: comments, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// POST /api/v1/orgs/:orgId/tasks/:id/comments — Add a comment to a task
router.post('/:id/comments', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const taskId = req.params.id;
    const { body } = req.body;

    if (!body || !String(body).trim()) {
      return res.status(400).json({ success: false, data: null, error: 'Comment body is required' });
    }

    const task = await Task.findOne({ _id: taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const comment = await TaskComment.create({
      orgId,
      taskId,
      userId,
      body: String(body).trim(),
    });

    await logAudit({
      orgId,
      userId,
      action: 'created',
      resource: 'task_comment',
      resourceId: comment._id,
      changes: { taskId, body: comment.body },
      ipAddress: req.ip,
    });

    const populated = await TaskComment.findOne({ _id: comment._id, orgId })
      .populate('userId', 'name email');

    res.status(201).json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// DELETE /api/v1/orgs/:orgId/tasks/:id/comments/:commentId — Delete a comment
router.delete('/:id/comments/:commentId', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { id: taskId, commentId } = req.params;

    const comment = await TaskComment.findOne({ _id: commentId, orgId, taskId, userId });
    if (!comment) {
      return res.status(404).json({ success: false, data: null, error: 'Comment not found or not authorized' });
    }

    await TaskComment.deleteOne({ _id: commentId });

    await logAudit({
      orgId,
      userId,
      action: 'deleted',
      resource: 'task_comment',
      resourceId: commentId,
      changes: { taskId, body: comment.body },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { message: 'Comment deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// GET /api/v1/orgs/:orgId/tasks/:id/activity — Unified activity timeline
router.get('/:id/activity', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const taskId = req.params.id;

    const task = await Task.findOne({ _id: taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const [auditLogs, comments] = await Promise.all([
      AuditLog.find({ orgId, resource: 'task', resourceId: taskId })
        .populate('userId', 'name email')
        .sort({ timestamp: 1 }),
      TaskComment.find({ orgId, taskId })
        .populate('userId', 'name email')
        .sort({ createdAt: 1 }),
    ]);

    const items = [];

    for (const log of auditLogs) {
      const actor = formatUser(log.userId);
      const at = log.timestamp;

      if (log.action === 'create' || log.action === 'created') {
        items.push(toActivityItem({
          type: 'task_created',
          at,
          actor,
          message: 'Created the task',
          meta: { auditLogId: log._id },
        }));
        continue;
      }

      if (log.action === 'delete' || log.action === 'deleted') {
        items.push(toActivityItem({
          type: 'task_deleted',
          at,
          actor,
          message: 'Deleted the task',
          meta: { auditLogId: log._id },
        }));
        continue;
      }

      if ((log.action === 'update' || log.action === 'updated') && log.changes && log.changes.before && log.changes.after) {
        const before = log.changes.before;
        const after = log.changes.after;
        let addedForLog = false;

        if (after.status && after.status !== before.status) {
          items.push(toActivityItem({
            type: 'status_changed',
            at,
            actor,
            message: `Changed status from "${safeStatusLabel(before.status)}" to "${safeStatusLabel(after.status)}"`,
            meta: { before: before.status, after: after.status, auditLogId: log._id },
          }));
          addedForLog = true;
        }

        if (after.assigneeId && String(after.assigneeId) !== String(before.assigneeId || '')) {
          items.push(toActivityItem({
            type: 'assignee_changed',
            at,
            actor,
            message: 'Changed the assignee',
            meta: { before: before.assigneeId || null, after: after.assigneeId, auditLogId: log._id },
          }));
          addedForLog = true;
        }

        if (!addedForLog) {
          items.push(toActivityItem({
            type: 'task_updated',
            at,
            actor,
            message: 'Updated the task',
            meta: { auditLogId: log._id },
          }));
        }
      } else {
        items.push(toActivityItem({
          type: 'task_activity',
          at,
          actor,
          message: `${log.action} ${log.resource}`,
          meta: { auditLogId: log._id },
        }));
      }
    }

    for (const c of comments) {
      items.push(toActivityItem({
        type: 'comment_added',
        at: c.createdAt,
        actor: formatUser(c.userId),
        message: c.body,
        meta: { commentId: c._id },
      }));
    }

    items.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

    res.json({ success: true, data: items, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
