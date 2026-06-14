const express = require('express');
const TaskTemplate = require('../models/TaskTemplate');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

// GET all templates for the org
router.get('/', checkPermission('read', 'taskTemplates'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const templates = await TaskTemplate.find({ orgId })
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: templates, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// GET single template
router.get('/:id', checkPermission('read', 'taskTemplates'), async (req, res) => {
  try {
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId: req.user.orgId })
      .populate('createdBy', 'name email');

    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// POST create template
router.post('/', checkPermission('create', 'taskTemplates'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { name, description, defaultStatus, defaultPriority, defaultTags, isRecurring, recurringSchedule } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, data: null, error: 'Name is required' });
    }

    const template = await TaskTemplate.create({
      orgId,
      name,
      description,
      defaultStatus,
      defaultPriority,
      defaultTags,
      isRecurring,
      recurringSchedule,
      createdBy: userId,
    });

    await logAudit({
      orgId,
      userId,
      action: 'created',
      resource: 'taskTemplate',
      resourceId: template._id,
      changes: { name, isRecurring },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// PUT update template
router.put('/:id', checkPermission('update', 'taskTemplates'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });

    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    const oldValues = { name: template.name, isRecurring: template.isRecurring };
    Object.assign(template, req.body);
    await template.save();

    await logAudit({
      orgId,
      userId,
      action: 'updated',
      resource: 'taskTemplate',
      resourceId: template._id,
      changes: { before: oldValues, after: req.body },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// DELETE template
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

module.exports = router;
