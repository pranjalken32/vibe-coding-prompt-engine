import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

export default function Header() {
  const { user, logout } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    loadUnread();
    const interval = setInterval(loadUnread, 30000);
    return () => clearInterval(interval);
  }, [user]);

  async function loadUnread() {
    try {
      const res = await api.getNotifications('?unreadOnly=true&limit=1');
      setUnreadCount(res.meta?.unreadCount || 0);
    } catch {
      /* ignore */
    }
  }

  if (!user) return null;

  return (
    <nav className="nav">
      <div className="container">
        <Link to="/" className="nav-brand">ETMP</Link>
        <div className="nav-links">
          <Link to="/">Dashboard</Link>
          <Link to="/tasks">Tasks</Link>
          <Link to="/reports">Reports</Link>
          <Link to="/notifications" style={{ position: 'relative' }}>
            🔔
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: '-6px', right: '-10px',
                background: '#ef4444', color: '#fff', borderRadius: '50%',
                fontSize: '10px', width: '16px', height: '16px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {unreadCount}
              </span>
            )}
          </Link>
          {(user.role === 'admin' || user.role === 'manager') && (
            <Link to="/audit-logs">Audit Logs</Link>
          )}
          <span style={{ color: '#6b7280', fontSize: '14px' }}>
            {user.name} ({user.role})
          </span>
          <button className="btn btn-secondary" onClick={logout} style={{ padding: '4px 12px', fontSize: '13px' }}>
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
