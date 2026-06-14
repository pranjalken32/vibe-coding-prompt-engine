import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

const priorityStyles = {
  low: { bg: '#d1fae5', color: '#065f46', label: 'Low' },
  medium: { bg: '#dbeafe', color: '#1e40af', label: 'Medium' },
  high: { bg: '#fed7aa', color: '#9a3412', label: 'High' },
  critical: { bg: '#fecaca', color: '#991b1b', label: 'Critical' },
};

export default function TaskDetail() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [auditEntries, setAuditEntries] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingBody, setEditingBody] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadTask();
    loadComments();
    loadAuditEntries();
  }, [taskId]);

  async function loadTask() {
    try {
      const res = await api.getTask(taskId);
      setTask(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadComments() {
    try {
      const res = await api.getComments(taskId);
      setComments(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadAuditEntries() {
    try {
      const res = await api.getAuditLogs(`?resource=task&resourceId=${taskId}&limit=20`);
      setAuditEntries(res.data || []);
    } catch {
      // audit log access may be restricted for some roles
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSubmitting(true);
    try {
      await api.createComment({ taskId, body: newComment.trim() });
      setNewComment('');
      loadComments();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateComment(commentId) {
    if (!editingBody.trim()) return;
    setSubmitting(true);
    try {
      await api.updateComment(commentId, { body: editingBody.trim() });
      setEditingCommentId(null);
      setEditingBody('');
      loadComments();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteComment(commentId) {
    if (!confirm('Delete this comment?')) return;
    try {
      await api.deleteComment(commentId);
      loadComments();
    } catch (err) {
      setError(err.message);
    }
  }

  function formatDate(dateStr) {
    return new Date(dateStr).toLocaleString();
  }

  function buildTimeline() {
    const items = [];

    auditEntries.forEach(entry => {
      items.push({
        type: 'audit',
        date: entry.createdAt,
        data: entry,
      });
    });

    comments.forEach(comment => {
      items.push({
        type: 'comment',
        date: comment.createdAt,
        data: comment,
      });
    });

    items.sort((a, b) => new Date(a.date) - new Date(b.date));
    return items;
  }

  if (!task) {
    return (
      <div>
        {error ? <div className="error-msg">{error}</div> : <p>Loading task...</p>}
      </div>
    );
  }

  const priority = priorityStyles[task.priority] || priorityStyles.medium;
  const timeline = buildTimeline();
  const canDeleteComments = user?.role === 'admin';

  return (
    <div>
      <div style={{ marginBottom: '16px' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/tasks')} style={{ padding: '4px 12px', fontSize: '13px' }}>
          ← Back to Tasks
        </button>
      </div>

      {error && <div className="error-msg">{error}</div>}

      {/* Task Info Card */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 700 }}>{task.title}</h1>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <span className="badge" style={{ background: priority.bg, color: priority.color }}>{priority.label}</span>
        </div>
        {task.description && (
          <p style={{ fontSize: '14px', color: '#555', marginBottom: '12px' }}>{task.description}</p>
        )}
        <div style={{ fontSize: '13px', color: '#6b7280', display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          {task.createdBy?.name && <span>Created by: {task.createdBy.name}</span>}
          {task.assigneeId?.name && <span>Assigned to: {task.assigneeId.name}</span>}
          {task.dueDate && <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
          <span>Created: {formatDate(task.createdAt)}</span>
          {task.tags?.length > 0 && <span>Tags: {task.tags.join(', ')}</span>}
        </div>
      </div>

      {/* Activity Timeline */}
      <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>Activity Timeline</h2>

      {timeline.length === 0 ? (
        <p style={{ color: '#9ca3af', marginBottom: '24px' }}>No activity yet.</p>
      ) : (
        <div style={{ marginBottom: '24px' }}>
          {timeline.map((item, idx) => (
            <div key={idx} style={{
              display: 'flex',
              gap: '12px',
              marginBottom: '2px',
              position: 'relative',
            }}>
              {/* Timeline line + dot */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '20px' }}>
                <div style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  background: item.type === 'comment' ? '#2563eb' : '#9ca3af',
                  marginTop: '6px',
                  flexShrink: 0,
                }} />
                {idx < timeline.length - 1 && (
                  <div style={{ width: '2px', flex: 1, background: '#e5e7eb', minHeight: '20px' }} />
                )}
              </div>

              {/* Content */}
              <div className="card" style={{ flex: 1, padding: '12px', marginBottom: '0' }}>
                {item.type === 'comment' ? (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '4px' }}>
                        <strong style={{ color: '#333' }}>{item.data.userId?.name || 'Unknown'}</strong> commented · {formatDate(item.data.createdAt)}
                      </div>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {(user?.id === item.data.userId?._id || canDeleteComments) && (
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '2px 6px', fontSize: '11px' }}
                            onClick={() => {
                              setEditingCommentId(item.data._id);
                              setEditingBody(item.data.body);
                            }}
                          >
                            Edit
                          </button>
                        )}
                        {canDeleteComments && (
                          <button
                            className="btn btn-danger"
                            style={{ padding: '2px 6px', fontSize: '11px' }}
                            onClick={() => handleDeleteComment(item.data._id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                    {editingCommentId === item.data._id ? (
                      <div style={{ marginTop: '4px' }}>
                        <textarea
                          value={editingBody}
                          onChange={e => setEditingBody(e.target.value)}
                          rows={2}
                          style={{ marginBottom: '6px' }}
                        />
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => handleUpdateComment(item.data._id)} disabled={submitting}>
                            Save
                          </button>
                          <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => { setEditingCommentId(null); setEditingBody(''); }}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p style={{ fontSize: '14px', whiteSpace: 'pre-wrap' }}>{item.data.body}</p>
                    )}
                  </div>
                ) : (
                  <div style={{ fontSize: '13px', color: '#6b7280' }}>
                    <span style={{ color: '#333', fontWeight: 500 }}>
                      {item.data.action === 'create' ? 'Task created' :
                       item.data.action === 'update' ? 'Task updated' :
                       item.data.action === 'delete' ? 'Task deleted' :
                       item.data.action}
                    </span>
                    {' · '}
                    {formatDate(item.data.createdAt)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Comment Form */}
      <div className="card">
        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '8px' }}>Add a Comment</h3>
        <form onSubmit={handleAddComment}>
          <textarea
            placeholder="Write a comment..."
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            rows={3}
            style={{ marginBottom: '8px' }}
          />
          <button className="btn btn-primary" type="submit" disabled={submitting || !newComment.trim()}>
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </form>
      </div>
    </div>
  );
}
