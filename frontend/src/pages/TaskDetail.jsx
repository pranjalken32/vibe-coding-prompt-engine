import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

export default function TaskDetail() {
  const { taskId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [newContent, setNewContent] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadTask();
    loadTimeline();
  }, [taskId]);

  async function loadTask() {
    try {
      const res = await api.getTask(taskId);
      setTask(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadTimeline() {
    try {
      const res = await api.getTaskActivity(taskId);
      setTimeline(res.data);
    } catch {
      // timeline may not be available
    }
  }

  async function handleAddEntry(e) {
    e.preventDefault();
    if (!newContent.trim()) return;
    try {
      await api.addTaskEntry(taskId, { content: newContent });
      setNewContent('');
      loadTimeline();
    } catch (err) {
      setError(err.message);
    }
  }

  const priorityColors = {
    low: { bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
    medium: { bg: '#dbeafe', color: '#1e40af', border: '#93c5fd' },
    high: { bg: '#fed7aa', color: '#9a3412', border: '#fdba74' },
    critical: { bg: '#fecaca', color: '#991b1b', border: '#fca5a5' },
  };

  if (error) return <div className="error-msg">{error}</div>;
  if (!task) return <div>Loading task...</div>;

  const pColor = priorityColors[task.priority] || priorityColors.medium;

  return (
    <div>
      <button className="btn btn-secondary" onClick={() => navigate('/tasks')} style={{ marginBottom: '16px' }}>
        ← Back to Tasks
      </button>
      <div className="card" style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>{task.title}</h2>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <span className="badge" style={{ background: pColor.bg, color: pColor.color, border: `1.5px solid ${pColor.border}`, fontWeight: 600 }}>
            {task.priority}
          </span>
        </div>
        {task.description && <p style={{ color: '#4b5563', marginBottom: '8px' }}>{task.description}</p>}
        <div style={{ fontSize: '13px', color: '#6b7280' }}>
          {task.assigneeId?.name && <span>Assigned to: <strong>{task.assigneeId.name}</strong></span>}
          {task.createdBy?.name && <span style={{ marginLeft: '16px' }}>Created by: <strong>{task.createdBy.name}</strong></span>}
          {task.dueDate && <span style={{ marginLeft: '16px' }}>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
        </div>
      </div>

      <h3 style={{ marginBottom: '12px' }}>Activity Timeline</h3>

      <div style={{ borderLeft: '2px solid #e5e7eb', paddingLeft: '20px', marginBottom: '16px' }}>
        {timeline.length === 0 ? (
          <p style={{ color: '#9ca3af' }}>No activity yet.</p>
        ) : (
          timeline.map((item, idx) => (
            <div key={item.id || idx} style={{ marginBottom: '16px', position: 'relative' }}>
              <div style={{
                position: 'absolute', left: '-27px', top: '4px',
                width: '12px', height: '12px', borderRadius: '50%',
                background: item.type === 'discussion' ? '#3b82f6' : '#9ca3af',
                border: '2px solid white',
              }} />
              <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '2px' }}>
                {new Date(item.timestamp).toLocaleString()}
                {item.user?.name && <span> — <strong>{item.user.name}</strong></span>}
              </div>
              {item.type === 'discussion' ? (
                <div className="card" style={{ padding: '10px 14px', background: '#f0f9ff' }}>
                  {item.content}
                </div>
              ) : (
                <div style={{ fontSize: '13px', color: '#4b5563' }}>
                  <span className="badge" style={{ background: '#f3f4f6', color: '#374151', marginRight: '6px' }}>
                    {item.action}
                  </span>
                  {item.changes && typeof item.changes === 'object' && (
                    <span style={{ color: '#6b7280' }}>
                      {JSON.stringify(item.changes).substring(0, 120)}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleAddEntry} style={{ display: 'flex', gap: '8px' }}>
        <input
          className="input"
          style={{ flex: 1 }}
          placeholder="Add a note..."
          value={newContent}
          onChange={e => setNewContent(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">Post</button>
      </form>
    </div>
  );
}
