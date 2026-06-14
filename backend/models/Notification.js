const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['task_assigned', 'task_updated', 'task_completed', 'task_discussed', 'mention'], default: 'task_updated' },
  title: { type: String, required: true },
  message: { type: String, default: '' },
  relatedResource: { type: String, default: 'task' },
  relatedResourceId: { type: mongoose.Schema.Types.ObjectId },
  isRead: { type: Boolean, default: false },
  triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
