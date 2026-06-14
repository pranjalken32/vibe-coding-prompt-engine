const mongoose = require('mongoose');

const taskTemplateSchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  defaultTitle: { type: String, default: '' },
  defaultDescription: { type: String, default: '' },
  defaultPriority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  defaultTags: [{ type: String }],
  defaultAssigneeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isRecurring: { type: Boolean, default: false },
  recurrencePattern: { type: String, enum: ['daily', 'weekly', 'biweekly', 'monthly', 'quarterly'], default: null },
  nextRunDate: { type: Date },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

taskTemplateSchema.index({ orgId: 1, isActive: 1 });

module.exports = mongoose.model('TaskTemplate', taskTemplateSchema);
