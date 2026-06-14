import { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api';

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [completion, setCompletion] = useState([]);
  const [error, setError] = useState('');
  const statusCanvasRef = useRef(null);
  const priorityCanvasRef = useRef(null);
  const completionCanvasRef = useRef(null);

  useEffect(() => {
    Promise.all([
      api.getReportSummary(),
      api.getReportCompletion(),
    ])
      .then(([sumRes, compRes]) => {
        setSummary(sumRes.data);
        setCompletion(compRes.data);
      })
      .catch(err => setError(err.message));
  }, []);

  useEffect(() => {
    if (!summary) return;
    drawStatusChart();
    drawPriorityChart();
  }, [summary]);

  useEffect(() => {
    if (completion.length === 0) return;
    drawCompletionChart();
  }, [completion]);

  function drawBarChart(canvas, labels, values, colors) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const max = Math.max(...values, 1);
    const barWidth = Math.floor((w - 60) / labels.length) - 10;
    const chartHeight = h - 50;

    labels.forEach((label, i) => {
      const barHeight = (values[i] / max) * chartHeight;
      const x = 50 + i * (barWidth + 10);
      const y = chartHeight - barHeight + 10;

      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, barWidth, barHeight);

      ctx.fillStyle = '#374151';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + barWidth / 2, h - 5);
      ctx.fillText(values[i], x + barWidth / 2, y - 5);
    });
  }

  function drawStatusChart() {
    const canvas = statusCanvasRef.current;
    if (!canvas || !summary) return;
    const labels = Object.keys(summary.byStatus);
    const values = Object.values(summary.byStatus);
    const colors = ['#3b82f6', '#f59e0b', '#8b5cf6', '#10b981'];
    drawBarChart(canvas, labels, values, colors);
  }

  function drawPriorityChart() {
    const canvas = priorityCanvasRef.current;
    if (!canvas || !summary) return;
    const labels = Object.keys(summary.byPriority);
    const values = Object.values(summary.byPriority);
    const colors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];
    drawBarChart(canvas, labels, values, colors);
  }

  function drawCompletionChart() {
    const canvas = completionCanvasRef.current;
    if (!canvas || completion.length === 0) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const values = completion.map(c => c.count);
    const max = Math.max(...values, 1);
    const chartH = h - 50;
    const stepX = (w - 60) / Math.max(completion.length - 1, 1);

    ctx.beginPath();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    completion.forEach((point, i) => {
      const x = 50 + i * stepX;
      const y = 10 + chartH - (point.count / max) * chartH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    const step = Math.max(1, Math.floor(completion.length / 5));
    completion.forEach((point, i) => {
      if (i % step === 0) {
        const x = 50 + i * stepX;
        ctx.fillText(point.date.slice(5), x, h - 5);
      }
    });
  }

  if (error) return <div className="error-msg">{error}</div>;
  if (!summary) return <div>Loading reports...</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Reports</h1>
      </div>
      <div className="stat-card" style={{ marginBottom: '16px' }}>
        <div className="number">{summary.totalTasks}</div>
        <div className="label">Total Tasks</div>
      </div>
      <div className="grid-2" style={{ gap: '16px', marginBottom: '16px' }}>
        <div className="card">
          <h3 style={{ marginBottom: '8px' }}>Tasks by Status</h3>
          <canvas ref={statusCanvasRef} width={400} height={220} />
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '8px' }}>Tasks by Priority</h3>
          <canvas ref={priorityCanvasRef} width={400} height={220} />
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '8px' }}>Completion Over Time (Last 30 Days)</h3>
        <canvas ref={completionCanvasRef} width={800} height={250} />
      </div>
    </div>
  );
}
