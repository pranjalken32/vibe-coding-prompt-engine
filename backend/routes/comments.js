const express = require('express');
const TaskComment = require('../models/TaskComment');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

// GET comments for a task
router.get('/tasks/:taskId/comments', checkPermission('read', 'comments'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { taskId } = req.params;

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

// POST add comment to task
router.post('/tasks/:taskId/comments', checkPermission('create', 'comments'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { taskId } = req.params;
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ success: false, data: null, error: 'Content is required' });
    }

    const task = await Task.findOne({ _id: taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const comment = await TaskComment.create({ orgId, taskId, userId, content });

    await logAudit({
      orgId,
      userId,
      action: 'created',
      resource: 'comment',
      resourceId: comment._id,
      changes: { taskId, content },
      ipAddress: req.ip,
    });

    // Notify task assignee and creator (no self-notification)
    const notifyUserIds = new Set();
    if (task.assigneeId && task.assigneeId.toString() !== userId.toString()) {
      notifyUserIds.add(task.assigneeId.toString());
    }
    if (task.createdBy && task.createdBy.toString() !== userId.toString()) {
      notifyUserIds.add(task.createdBy.toString());
    }

    for (const notifyUserId of notifyUserIds) {
      await Notification.create({
        orgId,
        userId: notifyUserId,
        type: 'task_discussed',
        title: 'New Discussion on Task',
        message: `New discussion on "${task.title}"`,
        relatedResource: 'task',
        relatedResourceId: task._id,
        triggeredBy: userId,
      });
    }

    const populated = await TaskComment.findById(comment._id).populate('userId', 'name email');
    res.status(201).json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// PUT update comment
router.put('/comments/:id', checkPermission('update', 'comments'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { content } = req.body;

    const comment = await TaskComment.findOne({ _id: req.params.id, orgId });
    if (!comment) {
      return res.status(404).json({ success: false, data: null, error: 'Comment not found' });
    }

    const oldContent = comment.content;
    comment.content = content;
    comment.editedAt = new Date();
    await comment.save();

    await logAudit({
      orgId,
      userId,
      action: 'updated',
      resource: 'comment',
      resourceId: comment._id,
      changes: { before: { content: oldContent }, after: { content } },
      ipAddress: req.ip,
    });

    const populated = await TaskComment.findById(comment._id).populate('userId', 'name email');
    res.json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// DELETE comment
router.delete('/comments/:id', checkPermission('delete', 'comments'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;

    const comment = await TaskComment.findOne({ _id: req.params.id, orgId });
    if (!comment) {
      return res.status(404).json({ success: false, data: null, error: 'Comment not found' });
    }

    await TaskComment.deleteOne({ _id: comment._id });

    await logAudit({
      orgId,
      userId,
      action: 'deleted',
      resource: 'comment',
      resourceId: comment._id,
      changes: { content: comment.content },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { message: 'Comment deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// GET activity timeline for a task
router.get('/tasks/:taskId/activity', checkPermission('read', 'comments'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { taskId } = req.params;

    const task = await Task.findOne({ _id: taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const AuditLog = require('../models/AuditLog');
    const [comments, auditEntries] = await Promise.all([
      TaskComment.find({ orgId, taskId }).populate('userId', 'name email'),
      AuditLog.find({ orgId, resource: 'task', resourceId: taskId }).populate('userId', 'name email'),
    ]);

    const timeline = [
      ...comments.map(c => ({
        type: 'discussion',
        user: c.userId,
        content: c.content,
        timestamp: c.createdAt,
        id: c._id,
      })),
      ...auditEntries.map(a => ({
        type: 'audit',
        user: a.userId,
        action: a.action,
        changes: a.changes,
        timestamp: a.timestamp || a.createdAt,
        id: a._id,
      })),
    ].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    res.json({ success: true, data: timeline, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
