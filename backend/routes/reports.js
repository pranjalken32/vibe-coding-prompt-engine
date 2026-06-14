const express = require('express');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

// GET /api/v1/orgs/:orgId/reports/summary — Task summary report
router.get('/summary', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;

    const [totalTasks, byStatus, byPriority] = await Promise.all([
      Task.countDocuments({ orgId }),
      Task.aggregate([
        { $match: { orgId: require('mongoose').Types.ObjectId(orgId) } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { orgId: require('mongoose').Types.ObjectId(orgId) } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
    ]);

    const statusMap = {};
    byStatus.forEach(s => { statusMap[s._id] = s.count; });
    const priorityMap = {};
    byPriority.forEach(p => { priorityMap[p._id] = p.count; });

    res.json({
      success: true,
      data: { totalTasks, byStatus: statusMap, byPriority: priorityMap },
      error: null,
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// GET /api/v1/orgs/:orgId/reports/completion — Completion over time
router.get('/completion', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const completedTasks = await Task.find({
      orgId,
      completedAt: { $gte: startDate },
      status: 'done',
    }).sort({ completedAt: 1 });

    const daily = {};
    completedTasks.forEach(t => {
      const day = t.completedAt.toISOString().split('T')[0];
      daily[day] = (daily[day] || 0) + 1;
    });

    const data = Object.entries(daily).map(([date, count]) => ({ date, count }));

    res.json({ success: true, data, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// GET /api/v1/orgs/:orgId/reports/overdue — Overdue tasks report
router.get('/overdue', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;

    const overdueTasks = await Task.find({
      orgId,
      dueDate: { $lt: new Date() },
      status: { $ne: 'done' },
    })
      .populate('assigneeId', 'name email')
      .sort({ dueDate: 1 });

    res.json({ success: true, data: overdueTasks, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// POST /api/v1/orgs/:orgId/reports/export — Export report (audit logged)
router.post('/export', checkPermission('create', 'reports'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { type = 'summary' } = req.body;

    const tasks = await Task.find({ orgId })
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email');

    const csvRows = ['Title,Status,Priority,Assignee,Due Date,Created'];
    tasks.forEach(t => {
      csvRows.push([
        t.title,
        t.status,
        t.priority,
        t.assigneeId?.name || '',
        t.dueDate ? t.dueDate.toISOString().split('T')[0] : '',
        t.createdAt.toISOString().split('T')[0],
      ].join(','));
    });

    await logAudit({
      orgId,
      userId,
      action: 'created',
      resource: 'report',
      resourceId: null,
      changes: { type, taskCount: tasks.length },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { csv: csvRows.join('\n'), count: tasks.length }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
