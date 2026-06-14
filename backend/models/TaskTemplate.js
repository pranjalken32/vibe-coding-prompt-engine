const mongoose = require('mongoose');

const taskTemplateSchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  defaultStatus: { type: String, enum: ['open', 'in_progress', 'review', 'done'], default: 'open' },
  defaultPriority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  defaultTags: [{ type: String }],
  isRecurring: { type: Boolean, default: false },
  recurringSchedule: {
    frequency: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'weekly' },
    dayOfWeek: { type: Number, min: 0, max: 6 },
    dayOfMonth: { type: Number, min: 1, max: 31 },
    time: { type: String, default: '09:00' },
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

module.exports = mongoose.model('TaskTemplate', taskTemplateSchema);
