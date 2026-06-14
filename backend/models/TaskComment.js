const mongoose = require('mongoose');

const taskCommentSchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  editedAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('TaskComment', taskCommentSchema);
