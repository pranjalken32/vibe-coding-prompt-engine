import { useState } from 'react';

export default function NotificationPreferences() {
  const [prefs, setPrefs] = useState({
    taskAssigned: true,
    taskUpdated: true,
    taskCompleted: true,
    taskDiscussed: true,
  });

  function togglePref(key) {
    setPrefs(prev => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="card" style={{ marginBottom: '16px' }}>
      <h3 style={{ marginBottom: '12px' }}>Notification Preferences</h3>
      {Object.entries(prefs).map(([key, value]) => (
        <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <input type="checkbox" checked={value} onChange={() => togglePref(key)} />
          <label style={{ fontSize: '14px' }}>
            {key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}
          </label>
        </div>
      ))}
    </div>
  );
}
