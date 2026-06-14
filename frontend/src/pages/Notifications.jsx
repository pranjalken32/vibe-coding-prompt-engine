import { useState, useEffect } from 'react';
import { api } from '../utils/api';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    try {
      const res = await api.getNotifications();
      setNotifications(res.data);
      setUnreadCount(res.meta?.unreadCount || 0);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleMarkRead(id) {
    try {
      await api.markNotificationRead(id);
      loadNotifications();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleMarkAllRead() {
    try {
      await api.markAllNotificationsRead();
      loadNotifications();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteNotification(id);
      loadNotifications();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Notifications {unreadCount > 0 && <span style={{ fontSize: '16px', color: '#ef4444' }}>({unreadCount} unread)</span>}</h1>
        {unreadCount > 0 && (
          <button className="btn btn-secondary" onClick={handleMarkAllRead}>Mark All Read</button>
        )}
      </div>
      {error && <div className="error-msg">{error}</div>}
      {notifications.length === 0 ? (
        <p style={{ color: '#9ca3af' }}>No notifications.</p>
      ) : (
        notifications.map((n) => (
          <div
            key={n._id}
            className="card"
            style={{
              padding: '12px',
              marginBottom: '8px',
              borderLeft: n.read ? '3px solid #e5e7eb' : '3px solid #3b82f6',
              opacity: n.read ? 0.7 : 1,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <strong style={{ fontSize: '14px' }}>{n.title}</strong>
                <p style={{ margin: '4px 0', fontSize: '13px', color: '#666' }}>{n.message}</p>
                <span style={{ fontSize: '11px', color: '#9ca3af' }}>{new Date(n.createdAt).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', gap: '4px' }}>
                {!n.read && (
                  <button className="btn btn-primary" onClick={() => handleMarkRead(n._id)} style={{ padding: '2px 8px', fontSize: '11px' }}>
                    Mark Read
                  </button>
                )}
                <button className="btn btn-danger" onClick={() => handleDelete(n._id)} style={{ padding: '2px 8px', fontSize: '11px' }}>
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
