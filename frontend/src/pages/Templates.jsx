import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

export default function Templates() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '', description: '', defaultPriority: 'medium', defaultStatus: 'open',
    defaultTags: '', isRecurring: false,
    recurringSchedule: { frequency: 'weekly', dayOfWeek: 1, dayOfMonth: 1, time: '09:00' },
  });

  const canCreate = ['admin', 'manager'].includes(user?.role);
  const canDelete = user?.role === 'admin';

  useEffect(() => { loadTemplates(); }, []);

  async function loadTemplates() {
    try {
      const res = await api.getTemplates();
      setTemplates(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  function resetForm() {
    setFormData({
      name: '', description: '', defaultPriority: 'medium', defaultStatus: 'open',
      defaultTags: '', isRecurring: false,
      recurringSchedule: { frequency: 'weekly', dayOfWeek: 1, dayOfMonth: 1, time: '09:00' },
    });
    setEditingTemplate(null);
    setShowForm(false);
  }

  function handleEdit(template) {
    setFormData({
      name: template.name,
      description: template.description,
      defaultPriority: template.defaultPriority,
      defaultStatus: template.defaultStatus,
      defaultTags: (template.defaultTags || []).join(', '),
      isRecurring: template.isRecurring,
      recurringSchedule: template.recurringSchedule || { frequency: 'weekly', dayOfWeek: 1, dayOfMonth: 1, time: '09:00' },
    });
    setEditingTemplate(template);
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const body = {
        ...formData,
        defaultTags: formData.defaultTags ? formData.defaultTags.split(',').map(t => t.trim()) : [],
      };
      if (editingTemplate) {
        await api.updateTemplate(editingTemplate._id, body);
      } else {
        await api.createTemplate(body);
      }
      resetForm();
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this template?')) return;
    try {
      await api.deleteTemplate(id);
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateTask(template) {
    try {
      await api.createTask({
        title: template.name,
        description: template.description,
        status: template.defaultStatus,
        priority: template.defaultPriority,
        tags: template.defaultTags,
      });
      setError('');
      alert('Task created from template!');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Task Templates</h1>
        {canCreate && !showForm && (
          <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
            New Template
          </button>
        )}
      </div>
      {error && <div className="error-msg">{error}</div>}
      {showForm && (
        <form className="card" onSubmit={handleSubmit} style={{ marginBottom: '16px' }}>
          <div className="form-group">
            <label>Name</label>
            <input className="input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea className="input" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Default Priority</label>
              <select className="input" value={formData.defaultPriority} onChange={e => setFormData({ ...formData, defaultPriority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Default Status</label>
              <select className="input" value={formData.defaultStatus} onChange={e => setFormData({ ...formData, defaultStatus: e.target.value })}>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Tags (comma-separated)</label>
            <input className="input" value={formData.defaultTags} onChange={e => setFormData({ ...formData, defaultTags: e.target.value })} />
          </div>
          <div className="form-group">
            <label>
              <input type="checkbox" checked={formData.isRecurring} onChange={e => setFormData({ ...formData, isRecurring: e.target.checked })} />
              {' '}Recurring Task
            </label>
          </div>
          {formData.isRecurring && (
            <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Frequency</label>
                <select className="input" value={formData.recurringSchedule.frequency}
                  onChange={e => setFormData({ ...formData, recurringSchedule: { ...formData.recurringSchedule, frequency: e.target.value } })}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" className="btn btn-primary">{editingTemplate ? 'Update' : 'Create'} Template</button>
            <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
          </div>
        </form>
      )}
      {templates.length === 0 ? (
        <p style={{ color: '#9ca3af' }}>No templates yet.</p>
      ) : (
        templates.map(t => (
          <div key={t._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{t.name}</h3>
                <span className={`badge ${t.defaultPriority}`}>{t.defaultPriority}</span>
                {t.isRecurring && <span className="badge" style={{ background: '#dbeafe', color: '#1e40af' }}>Recurring ({t.recurringSchedule?.frequency})</span>}
              </div>
              {t.description && <p style={{ fontSize: '14px', color: '#666', marginBottom: '4px' }}>{t.description}</p>}
              {t.defaultTags?.length > 0 && (
                <div style={{ fontSize: '12px', color: '#9ca3af' }}>Tags: {t.defaultTags.join(', ')}</div>
              )}
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button className="btn btn-primary" onClick={() => handleCreateTask(t)} style={{ padding: '4px 10px', fontSize: '12px' }}>Use</button>
              {canCreate && <button className="btn btn-secondary" onClick={() => handleEdit(t)} style={{ padding: '4px 10px', fontSize: '12px' }}>Edit</button>}
              {canDelete && <button className="btn btn-danger" onClick={() => handleDelete(t._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>Delete</button>}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
