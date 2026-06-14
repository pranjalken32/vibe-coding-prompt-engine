const priorityColors = {
  low: { bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
  medium: { bg: '#dbeafe', color: '#1e40af', border: '#93c5fd' },
  high: { bg: '#fed7aa', color: '#9a3412', border: '#fdba74' },
  critical: { bg: '#fecaca', color: '#991b1b', border: '#fca5a5' },
};

import { useNavigate } from 'react-router-dom';

export default function TaskCard({ task, onEdit, onDelete, canEdit, canDelete }) {
  const navigate = useNavigate();
  const pColor = priorityColors[task.priority] || priorityColors.medium;

  return (
    <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{task.title}</h3>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <span className="badge" style={{ background: pColor.bg, color: pColor.color, border: `1.5px solid ${pColor.border}`, fontWeight: 600 }}>{task.priority}</span>
        </div>
        {task.description && (
          <p style={{ fontSize: '14px', color: '#666', marginBottom: '8px' }}>{task.description}</p>
        )}
        <div style={{ fontSize: '12px', color: '#9ca3af' }}>
          {task.assigneeId?.name && <span>Assigned to: {task.assigneeId.name}</span>}
          {task.dueDate && <span style={{ marginLeft: '12px' }}>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
        </div>
      </div>
      <div style={{ display: 'flex', gap: '6px' }}>
        <button className="btn btn-secondary" onClick={() => navigate(`/tasks/${task._id}`)} style={{ padding: '4px 10px', fontSize: '12px' }}>View</button>
        {canEdit && <button className="btn btn-primary" onClick={() => onEdit(task)} style={{ padding: '4px 10px', fontSize: '12px' }}>Edit</button>}
        {canDelete && <button className="btn btn-danger" onClick={() => onDelete(task._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>Delete</button>}
      </div>
    </div>
  );
}
