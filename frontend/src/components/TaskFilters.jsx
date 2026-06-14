const STATUS_OPTIONS = ['', 'open', 'in_progress', 'review', 'done'];
const PRIORITY_OPTIONS = ['', 'low', 'medium', 'high', 'critical'];

const filterBarStyle = {
  display: 'flex',
  gap: '10px',
  flexWrap: 'wrap',
  alignItems: 'center',
  marginBottom: '16px',
  padding: '12px',
  background: '#1f2937',
  borderRadius: '8px',
};

const inputStyle = {
  padding: '6px 10px',
  borderRadius: '6px',
  border: '1px solid #374151',
  background: '#111827',
  color: '#e5e7eb',
  fontSize: '14px',
};

const selectStyle = { ...inputStyle, cursor: 'pointer' };

const clearBtnStyle = {
  padding: '6px 14px',
  borderRadius: '6px',
  border: 'none',
  background: '#374151',
  color: '#e5e7eb',
  cursor: 'pointer',
  fontSize: '13px',
};

export default function TaskFilters({ filters, users, onChange, onClear }) {
  function handleChange(key, value) {
    onChange({ ...filters, [key]: value });
  }

  const hasFilters = filters.search || filters.status || filters.priority || filters.assigneeId;

  return (
    <div style={filterBarStyle}>
      <input
        type="text"
        placeholder="Search tasks..."
        value={filters.search}
        onChange={(e) => handleChange('search', e.target.value)}
        style={{ ...inputStyle, flex: '1 1 200px', minWidth: '180px' }}
      />
      <select value={filters.status} onChange={(e) => handleChange('status', e.target.value)} style={selectStyle}>
        <option value="">All Statuses</option>
        {STATUS_OPTIONS.filter(Boolean).map((s) => (
          <option key={s} value={s}>
            {s.replace('_', ' ')}
          </option>
        ))}
      </select>
      <select value={filters.priority} onChange={(e) => handleChange('priority', e.target.value)} style={selectStyle}>
        <option value="">All Priorities</option>
        {PRIORITY_OPTIONS.filter(Boolean).map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      <select value={filters.assigneeId} onChange={(e) => handleChange('assigneeId', e.target.value)} style={selectStyle}>
        <option value="">All Assignees</option>
        {users.map((u) => (
          <option key={u._id} value={u._id}>
            {u.name}
          </option>
        ))}
      </select>
      {hasFilters && (
        <button style={clearBtnStyle} onClick={onClear}>
          Clear Filters
        </button>
      )}
    </div>
  );
}
