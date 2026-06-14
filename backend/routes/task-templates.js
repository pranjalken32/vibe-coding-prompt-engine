const express = require('express');
const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);

router.get('/', checkPermission('read', 'taskTemplates'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { page = 1, limit = 20, recurring } = req.query;

    const filter = { orgId };
    if (recurring === 'true') filter.isRecurring = true;

    const total = await TaskTemplate.countDocuments(filter);
    const templates = await TaskTemplate.find(filter)
      .populate('createdBy', 'name email')
      .populate('defaultAssigneeId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      data: templates,
      error: null,
      meta: { page: Number(page), limit: Number(limit), total },
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/:id', checkPermission('read', 'taskTemplates'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId })
      .populate('createdBy', 'name email')
      .populate('defaultAssigneeId', 'name email');

    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.post('/', checkPermission('create', 'taskTemplates'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { name, description, defaultTitle, defaultDescription, defaultPriority, defaultTags, defaultAssigneeId, isRecurring, recurrencePattern, nextRunDate } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, data: null, error: 'Name is required' });
    }

    const template = await TaskTemplate.create({
      orgId,
      name,
      description,
      defaultTitle,
      defaultDescription,
      defaultPriority,
      defaultTags,
      defaultAssigneeId,
      isRecurring,
      recurrencePattern: isRecurring ? recurrencePattern : null,
      nextRunDate: isRecurring ? nextRunDate : null,
      createdBy: userId,
    });

    await logAudit({
      orgId,
      userId,
      action: 'created',
      resource: 'taskTemplate',
      resourceId: template._id,
      changes: { name, isRecurring, recurrencePattern },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/:id', checkPermission('update', 'taskTemplates'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const updates = req.body;

    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    const oldValues = { name: template.name, isRecurring: template.isRecurring };
    Object.assign(template, updates);
    await template.save();

    await logAudit({
      orgId,
      userId,
      action: 'updated',
      resource: 'taskTemplate',
      resourceId: template._id,
      changes: { before: oldValues, after: updates },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.delete('/:id', checkPermission('delete', 'taskTemplates'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;

    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    await TaskTemplate.deleteOne({ _id: template._id });

    await logAudit({
      orgId,
      userId,
      action: 'deleted',
      resource: 'taskTemplate',
      resourceId: template._id,
      changes: { name: template.name },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { message: 'Template deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.post('/:id/create-task', checkPermission('create', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;

    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    const task = await Task.create({
      orgId,
      title: req.body.title || template.defaultTitle || template.name,
      description: req.body.description || template.defaultDescription,
      priority: template.defaultPriority,
      tags: template.defaultTags,
      assigneeId: template.defaultAssigneeId,
      createdBy: userId,
    });

    await logAudit({
      orgId,
      userId,
      action: 'created',
      resource: 'task',
      resourceId: task._id,
      changes: { title: task.title, fromTemplate: template.name },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: task, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
