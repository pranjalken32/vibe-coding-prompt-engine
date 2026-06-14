import { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api';

function drawBarChart(canvas, data, title) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  const entries = Object.entries(data);
  if (entries.length === 0) return;

  const maxVal = Math.max(...entries.map(([, v]) => v), 1);
  const barWidth = Math.floor((width - 60) / entries.length) - 10;
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  ctx.fillStyle = '#374151';
  ctx.font = '14px sans-serif';
  ctx.fillText(title, 10, 20);

  entries.forEach(([label, value], i) => {
    const x = 40 + i * (barWidth + 10);
    const barHeight = (value / maxVal) * (height - 60);
    const y = height - 30 - barHeight;

    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, barWidth, barHeight);

    ctx.fillStyle = '#374151';
    ctx.font = '11px sans-serif';
    ctx.fillText(label, x, height - 10);
    ctx.fillText(value.toString(), x + barWidth / 2 - 5, y - 5);
  });
}

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const statusChartRef = useRef(null);
  const priorityChartRef = useRef(null);

  useEffect(() => {
    loadReport();
  }, []);

  useEffect(() => {
    if (summary) {
      drawBarChart(statusChartRef.current, summary.byStatus, 'Tasks by Status');
      drawBarChart(priorityChartRef.current, summary.byPriority, 'Tasks by Priority');
    }
  }, [summary]);

  async function loadReport() {
    try {
      const res = await api.getReportSummary();
      setSummary(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) return <div className="error-msg">{error}</div>;
  if (!summary) return <div>Loading reports...</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Reports</h1>
      </div>
      <div className="grid-4">
        <div className="stat-card">
          <div className="number">{summary.totalTasks}</div>
          <div className="label">Total Tasks</div>
        </div>
        <div className="stat-card">
          <div className="number">{summary.completionRate}%</div>
          <div className="label">Completion Rate</div>
        </div>
        <div className="stat-card">
          <div className="number">{summary.overdue}</div>
          <div className="label">Overdue</div>
        </div>
        <div className="stat-card">
          <div className="number">{summary.completedThisMonth}</div>
          <div className="label">Completed This Month</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: '20px' }}>
        <div className="card" style={{ padding: '16px' }}>
          <canvas ref={statusChartRef} width={400} height={250} />
        </div>
        <div className="card" style={{ padding: '16px' }}>
          <canvas ref={priorityChartRef} width={400} height={250} />
        </div>
      </div>
    </div>
  );
}
