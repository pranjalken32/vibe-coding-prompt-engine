const mongoose = require('mongoose');

const taskCommentSchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true },
}, { timestamps: true });

taskCommentSchema.index({ orgId: 1, taskId: 1, createdAt: -1 });

module.exports = mongoose.model('TaskComment', taskCommentSchema);
