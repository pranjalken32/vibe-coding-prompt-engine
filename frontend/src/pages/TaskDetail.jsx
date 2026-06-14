import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

const priorityColors = {
  low: { bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
  medium: { bg: '#dbeafe', color: '#1e40af', border: '#93c5fd' },
  high: { bg: '#fed7aa', color: '#9a3412', border: '#fdba74' },
  critical: { bg: '#fecaca', color: '#991b1b', border: '#fca5a5' },
};

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadTask();
    loadComments();
  }, [id]);

  async function loadTask() {
    try {
      const res = await api.getTask(id);
      setTask(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadComments() {
    try {
      const res = await api.getComments(id);
      setComments(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await api.createComment(id, { content: newComment });
      setNewComment('');
      loadComments();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteComment(commentId) {
    if (!confirm('Delete this comment?')) return;
    try {
      await api.deleteComment(id, commentId);
      loadComments();
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) return <div className="error-msg">{error}</div>;
  if (!task) return <div>Loading task...</div>;

  const pColor = priorityColors[task.priority] || priorityColors.medium;

  return (
    <div>
      <button className="btn btn-secondary" onClick={() => navigate('/tasks')} style={{ marginBottom: '16px' }}>
        ← Back to Tasks
      </button>
      <div className="card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <h2 style={{ margin: 0 }}>{task.title}</h2>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <span className="badge" style={{ background: pColor.bg, color: pColor.color, border: `1px solid ${pColor.border}`, fontWeight: 600 }}>{task.priority}</span>
        </div>
        {task.description && <p style={{ color: '#666', marginBottom: '8px' }}>{task.description}</p>}
        <div style={{ fontSize: '13px', color: '#9ca3af' }}>
          {task.assigneeId?.name && <span>Assigned to: {task.assigneeId.name} · </span>}
          {task.createdBy?.name && <span>Created by: {task.createdBy.name} · </span>}
          {task.dueDate && <span>Due: {new Date(task.dueDate).toLocaleDateString()} · </span>}
          <span>Created: {new Date(task.createdAt).toLocaleString()}</span>
        </div>
      </div>

      <h3 style={{ marginBottom: '12px' }}>Activity Timeline</h3>

      <form onSubmit={handleAddComment} style={{ marginBottom: '20px', display: 'flex', gap: '8px' }}>
        <input
          type="text"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          className="form-input"
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn btn-primary">Post</button>
      </form>

      {comments.length === 0 ? (
        <p style={{ color: '#9ca3af' }}>No comments yet.</p>
      ) : (
        comments.map((c) => (
          <div key={c._id} className="card" style={{ padding: '12px', marginBottom: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span style={{ fontWeight: 600, fontSize: '14px' }}>{c.userId?.name || 'Unknown'}</span>
                <span style={{ color: '#9ca3af', fontSize: '12px', marginLeft: '8px' }}>
                  {new Date(c.createdAt).toLocaleString()}
                </span>
                {c.type !== 'comment' && (
                  <span className="badge" style={{ marginLeft: '8px', fontSize: '11px' }}>{c.type}</span>
                )}
              </div>
              {user?.role === 'admin' && (
                <button
                  className="btn btn-danger"
                  onClick={() => handleDeleteComment(c._id)}
                  style={{ padding: '2px 8px', fontSize: '11px' }}
                >
                  Delete
                </button>
              )}
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '14px' }}>{c.content}</p>
          </div>
        ))
      )}
    </div>
  );
}
