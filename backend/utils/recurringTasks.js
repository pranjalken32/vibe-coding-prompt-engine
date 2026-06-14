const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');
const { logAudit } = require('./auditHelper');

async function processRecurringTasks() {
  try {
    const recurringTemplates = await TaskTemplate.find({ isRecurring: true });

    for (const template of recurringTemplates) {
      const shouldCreate = shouldCreateTask(template.recurringSchedule);
      if (!shouldCreate) continue;

      const task = await Task.create({
        orgId: template.orgId,
        title: `[Recurring] ${template.name}`,
        description: template.description,
        status: template.defaultStatus || 'open',
        priority: template.defaultPriority || 'medium',
        tags: template.defaultTags || [],
        createdBy: template.createdBy,
      });

      await logAudit({
        orgId: template.orgId,
        userId: template.createdBy,
        action: 'created',
        resource: 'task',
        resourceId: task._id,
        changes: { title: task.title, source: 'recurring', templateId: template._id },
      });
    }
  } catch (err) {
    console.error('Recurring task processing failed:', err.message);
  }
}

function shouldCreateTask(schedule) {
  const now = new Date();
  const { frequency, dayOfWeek, dayOfMonth } = schedule;

  if (frequency === 'daily') return true;
  if (frequency === 'weekly') return now.getDay() === (dayOfWeek || 1);
  if (frequency === 'monthly') return now.getDate() === (dayOfMonth || 1);

  return false;
}

module.exports = { processRecurringTasks, shouldCreateTask };
