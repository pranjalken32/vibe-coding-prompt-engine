const express = require('express');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);

router.get('/summary', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;

    const [totalTasks, byStatus, byPriority, overdue, completedThisMonth] = await Promise.all([
      Task.countDocuments({ orgId }),
      Task.aggregate([
        { $match: { orgId: require('mongoose').Types.ObjectId(orgId) } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { orgId: require('mongoose').Types.ObjectId(orgId) } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Task.countDocuments({
        orgId,
        dueDate: { $lt: new Date() },
        status: { $ne: 'done' },
      }),
      Task.countDocuments({
        orgId,
        status: 'done',
        completedAt: {
          $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      }),
    ]);

    const statusMap = {};
    byStatus.forEach(s => { statusMap[s._id] = s.count; });

    const priorityMap = {};
    byPriority.forEach(p => { priorityMap[p._id] = p.count; });

    res.json({
      success: true,
      data: {
        totalTasks,
        byStatus: statusMap,
        byPriority: priorityMap,
        overdue,
        completedThisMonth,
        completionRate: totalTasks > 0 ? Math.round(((statusMap.done || 0) / totalTasks) * 100) : 0,
      },
      error: null,
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/by-assignee', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;

    const report = await Task.aggregate([
      { $match: { orgId: require('mongoose').Types.ObjectId(orgId) } },
      {
        $group: {
          _id: '$assigneeId',
          total: { $sum: 1 },
          open: { $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'assignee',
        },
      },
      { $unwind: { path: '$assignee', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          assigneeId: '$_id',
          assigneeName: { $ifNull: ['$assignee.name', 'Unassigned'] },
          total: 1,
          open: 1,
          inProgress: 1,
          done: 1,
        },
      },
    ]);

    res.json({ success: true, data: report, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/completion-trend', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const trend = await Task.aggregate([
      {
        $match: {
          orgId: require('mongoose').Types.ObjectId(orgId),
          completedAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$completedAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ success: true, data: trend, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
