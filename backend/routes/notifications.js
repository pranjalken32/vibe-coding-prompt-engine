const express = require('express');
const Notification = require('../models/Notification');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

// GET all notifications for the current user
router.get('/', checkPermission('read', 'notifications'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { page = 1, limit = 20, unreadOnly } = req.query;

    const filter = { orgId, userId };
    if (unreadOnly === 'true') filter.isRead = false;

    const total = await Notification.countDocuments(filter);
    const notifications = await Notification.find(filter)
      .populate('triggeredBy', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const unreadCount = await Notification.countDocuments({ orgId, userId, isRead: false });

    res.json({
      success: true,
      data: notifications,
      error: null,
      meta: { page: Number(page), limit: Number(limit), total, unreadCount },
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// PUT mark notification as read
router.put('/:id/read', checkPermission('update', 'notifications'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const notification = await Notification.findOne({ _id: req.params.id, orgId, userId });

    if (!notification) {
      return res.status(404).json({ success: false, data: null, error: 'Notification not found' });
    }

    notification.isRead = true;
    await notification.save();

    await logAudit({
      orgId,
      userId,
      action: 'updated',
      resource: 'notification',
      resourceId: notification._id,
      changes: { isRead: true },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: notification, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// PUT mark all notifications as read
router.put('/read-all', checkPermission('update', 'notifications'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const result = await Notification.updateMany({ orgId, userId, isRead: false }, { isRead: true });

    await logAudit({
      orgId,
      userId,
      action: 'updated',
      resource: 'notification',
      resourceId: null,
      changes: { markedAllRead: true, count: result.modifiedCount },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { modifiedCount: result.modifiedCount }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// DELETE a notification
router.delete('/:id', checkPermission('delete', 'notifications'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const notification = await Notification.findOne({ _id: req.params.id, orgId, userId });

    if (!notification) {
      return res.status(404).json({ success: false, data: null, error: 'Notification not found' });
    }

    await Notification.deleteOne({ _id: notification._id });

    await logAudit({
      orgId,
      userId,
      action: 'deleted',
      resource: 'notification',
      resourceId: notification._id,
      changes: { title: notification.title },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { message: 'Notification deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
