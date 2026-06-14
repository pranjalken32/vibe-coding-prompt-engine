const express = require('express');
const TaskComment = require('../models/TaskComment');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);

router.get('/', checkPermission('read', 'comments'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { taskId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const task = await Task.findOne({ _id: taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const total = await TaskComment.countDocuments({ orgId, taskId });
    const comments = await TaskComment.find({ orgId, taskId })
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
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

router.post('/', checkPermission('create', 'comments'), async (req, res) => {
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

    const comment = await TaskComment.create({
      orgId,
      taskId,
      userId,
      content,
      type: 'comment',
    });

    await logAudit({
      orgId,
      userId,
      action: 'created',
      resource: 'comment',
      resourceId: comment._id,
      changes: { taskId, content },
      ipAddress: req.ip,
    });

    const populated = await TaskComment.findById(comment._id).populate('userId', 'name email');

    res.status(201).json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/:commentId', checkPermission('update', 'comments'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { taskId, commentId } = req.params;
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ success: false, data: null, error: 'Content is required' });
    }

    const comment = await TaskComment.findOne({ _id: commentId, orgId, taskId });
    if (!comment) {
      return res.status(404).json({ success: false, data: null, error: 'Comment not found' });
    }

    const oldContent = comment.content;
    comment.content = content;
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

router.delete('/:commentId', checkPermission('delete', 'comments'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { taskId, commentId } = req.params;

    const comment = await TaskComment.findOne({ _id: commentId, orgId, taskId });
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

module.exports = router;
