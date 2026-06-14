const express = require('express');
const Task = require('../models/Task');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

const router = express.Router();

router.use(authMiddleware);

// Task distribution by status
router.get('/distribution/status', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const distribution = await Task.aggregate([
      { $match: { orgId: orgId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const result = distribution.map((d) => ({ status: d._id, count: d.count }));
    res.json({ success: true, data: result, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Task distribution by priority
router.get('/distribution/priority', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const distribution = await Task.aggregate([
      { $match: { orgId: orgId } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const result = distribution.map((d) => ({ priority: d._id, count: d.count }));
    res.json({ success: true, data: result, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Tasks created over last 30 days
router.get('/tasks-over-time', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const tasksOverTime = await Task.aggregate([
      { $match: { orgId: orgId, createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const result = tasksOverTime.map((d) => ({ date: d._id, count: d.count }));
    res.json({ success: true, data: result, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Team workload — tasks assigned per user
router.get('/team-workload', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;

    const workload = await Task.aggregate([
      { $match: { orgId: orgId, assigneeId: { $ne: null } } },
      {
        $group: {
          _id: '$assigneeId',
          totalTasks: { $sum: 1 },
          openTasks: { $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] } },
          inProgressTasks: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          reviewTasks: { $sum: { $cond: [{ $eq: ['$status', 'review'] }, 1, 0] } },
          doneTasks: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          name: '$user.name',
          email: '$user.email',
          totalTasks: 1,
          openTasks: 1,
          inProgressTasks: 1,
          reviewTasks: 1,
          doneTasks: 1,
        },
      },
      { $sort: { totalTasks: -1 } },
    ]);

    res.json({ success: true, data: workload, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
