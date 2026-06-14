const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');
const { logAudit } = require('./auditHelper');

function getNextRunDate(currentDate, pattern) {
  const next = new Date(currentDate);
  switch (pattern) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'biweekly':
      next.setDate(next.getDate() + 14);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    default:
      next.setDate(next.getDate() + 1);
  }
  return next;
}

async function processRecurringTasks() {
  const now = new Date();
  const dueTemplates = await TaskTemplate.find({
    isRecurring: true,
    isActive: true,
    nextRunDate: { $lte: now },
  });

  const results = [];

  for (const template of dueTemplates) {
    const task = await Task.create({
      orgId: template.orgId,
      title: template.defaultTitle || template.name,
      description: template.defaultDescription,
      priority: template.defaultPriority,
      tags: template.defaultTags,
      assigneeId: template.defaultAssigneeId,
      createdBy: template.createdBy,
    });

    await logAudit({
      orgId: template.orgId,
      userId: template.createdBy,
      action: 'created',
      resource: 'task',
      resourceId: task._id,
      changes: { title: task.title, fromRecurringTemplate: template.name },
    });

    template.nextRunDate = getNextRunDate(now, template.recurrencePattern);
    await template.save();

    results.push({ templateId: template._id, taskId: task._id });
  }

  return results;
}

module.exports = { processRecurringTasks, getNextRunDate };
