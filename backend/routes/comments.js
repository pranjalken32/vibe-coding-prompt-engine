const express = require('express');
const TaskComment = require('../models/TaskComment');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

// GET /api/v1/orgs/:orgId/comments?taskId=xxx — list comments for a task
router.get('/', checkPermission('read', 'comments'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { taskId, page = 1, limit = 50 } = req.query;

    if (!taskId) {
      return res.status(400).json({ success: false, data: null, error: 'taskId query parameter is required' });
    }

    const filter = { orgId, taskId };
    const total = await TaskComment.countDocuments(filter);
    const comments = await TaskComment.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      data: comments,
      error: null,
      meta: { page: Number(page), limit: Number(limit), total },
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// GET /api/v1/orgs/:orgId/comments/:id — get single comment
router.get('/:id', checkPermission('read', 'comments'), async (req, res) => {
  try {
    const comment = await TaskComment.findOne({ _id: req.params.id, orgId: req.user.orgId })
      .populate('userId', 'name email');

    if (!comment) {
      return res.status(404).json({ success: false, data: null, error: 'Comment not found' });
    }

    res.json({ success: true, data: comment, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// POST /api/v1/orgs/:orgId/comments — create comment
router.post('/', checkPermission('create', 'comments'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { taskId, body } = req.body;

    if (!taskId || !body) {
      return res.status(400).json({ success: false, data: null, error: 'taskId and body are required' });
    }

    const task = await Task.findOne({ _id: taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const comment = await TaskComment.create({ orgId, taskId, userId, body });

    await logAudit({
      orgId,
      userId,
      action: 'created',
      resource: 'comment',
      resourceId: comment._id,
      changes: { taskId, body },
      ipAddress: req.ip,
    });

    const populated = await TaskComment.findById(comment._id).populate('userId', 'name email');

    res.status(201).json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// PUT /api/v1/orgs/:orgId/comments/:id — update comment
router.put('/:id', checkPermission('update', 'comments'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { body } = req.body;

    if (!body) {
      return res.status(400).json({ success: false, data: null, error: 'body is required' });
    }

    const comment = await TaskComment.findOne({ _id: req.params.id, orgId });
    if (!comment) {
      return res.status(404).json({ success: false, data: null, error: 'Comment not found' });
    }

    const oldBody = comment.body;
    comment.body = body;
    await comment.save();

    await logAudit({
      orgId,
      userId,
      action: 'updated',
      resource: 'comment',
      resourceId: comment._id,
      changes: { before: { body: oldBody }, after: { body } },
      ipAddress: req.ip,
    });

    const populated = await TaskComment.findById(comment._id).populate('userId', 'name email');

    res.json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// DELETE /api/v1/orgs/:orgId/comments/:id — delete comment
router.delete('/:id', checkPermission('delete', 'comments'), async (req, res) => {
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
      changes: { taskId: comment.taskId, body: comment.body },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { deleted: true }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
