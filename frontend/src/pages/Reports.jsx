import { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../utils/api';

const STATUS_COLORS = { open: '#3b82f6', in_progress: '#f59e0b', review: '#8b5cf6', done: '#10b981' };
const PRIORITY_COLORS = { low: '#10b981', medium: '#3b82f6', high: '#f97316', critical: '#ef4444' };
const WORKLOAD_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16'];

function drawPieChart(canvas, data, colorMap) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const total = data.reduce((s, d) => s + d.count, 0);
  if (total === 0) {
    ctx.fillStyle = '#6b7280';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No data', w / 2, h / 2);
    return;
  }

  const cx = w * 0.35;
  const cy = h / 2;
  const r = Math.min(cx, cy) - 20;
  let startAngle = -Math.PI / 2;

  data.forEach((d) => {
    const sliceAngle = (d.count / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = colorMap[d.label] || '#6b7280';
    ctx.fill();
    startAngle += sliceAngle;
  });

  const legendX = w * 0.7;
  let legendY = 30;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  data.forEach((d) => {
    ctx.fillStyle = colorMap[d.label] || '#6b7280';
    ctx.fillRect(legendX, legendY - 10, 14, 14);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillText(`${d.label} (${d.count})`, legendX + 20, legendY);
    legendY += 22;
  });
}

function drawBarChart(canvas, data, barColor) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (data.length === 0) {
    ctx.fillStyle = '#6b7280';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No data', w / 2, h / 2);
    return;
  }

  const padding = { top: 20, right: 20, bottom: 60, left: 50 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;
  const maxVal = Math.max(...data.map((d) => d.count), 1);

  // Y-axis gridlines
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 0.5;
  ctx.fillStyle = '#9ca3af';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  const ySteps = 5;
  for (let i = 0; i <= ySteps; i++) {
    const yVal = Math.round((maxVal / ySteps) * i);
    const y = padding.top + chartH - (chartH * i) / ySteps;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(w - padding.right, y);
    ctx.stroke();
    ctx.fillText(String(yVal), padding.left - 8, y + 4);
  }

  const barWidth = Math.max(Math.min(chartW / data.length - 4, 30), 8);
  const gap = (chartW - barWidth * data.length) / (data.length + 1);

  data.forEach((d, i) => {
    const x = padding.left + gap + i * (barWidth + gap);
    const barH = (d.count / maxVal) * chartH;
    const y = padding.top + chartH - barH;

    ctx.fillStyle = barColor || '#3b82f6';
    ctx.fillRect(x, y, barWidth, barH);

    // X-axis labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    const label = d.label.length > 6 ? d.label.slice(5) : d.label;
    ctx.save();
    ctx.translate(x + barWidth / 2, padding.top + chartH + 12);
    ctx.rotate(Math.PI / 4);
    ctx.fillText(label, 0, 0);
    ctx.restore();
  });
}

function drawStackedBarChart(canvas, data) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (data.length === 0) {
    ctx.fillStyle = '#6b7280';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No data', w / 2, h / 2);
    return;
  }

  const padding = { top: 20, right: 20, bottom: 60, left: 50 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;
  const maxVal = Math.max(...data.map((d) => d.totalTasks), 1);

  const segments = [
    { key: 'openTasks', color: STATUS_COLORS.open, label: 'Open' },
    { key: 'inProgressTasks', color: STATUS_COLORS.in_progress, label: 'In Progress' },
    { key: 'reviewTasks', color: STATUS_COLORS.review, label: 'Review' },
    { key: 'doneTasks', color: STATUS_COLORS.done, label: 'Done' },
  ];

  // Y-axis
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 0.5;
  ctx.fillStyle = '#9ca3af';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  const ySteps = 5;
  for (let i = 0; i <= ySteps; i++) {
    const yVal = Math.round((maxVal / ySteps) * i);
    const y = padding.top + chartH - (chartH * i) / ySteps;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(w - padding.right, y);
    ctx.stroke();
    ctx.fillText(String(yVal), padding.left - 8, y + 4);
  }

  const barWidth = Math.max(Math.min(chartW / data.length - 8, 40), 12);
  const gap = (chartW - barWidth * data.length) / (data.length + 1);

  data.forEach((d, i) => {
    const x = padding.left + gap + i * (barWidth + gap);
    let yOffset = 0;

    segments.forEach((seg) => {
      const val = d[seg.key] || 0;
      const segH = (val / maxVal) * chartH;
      const y = padding.top + chartH - yOffset - segH;
      ctx.fillStyle = seg.color;
      ctx.fillRect(x, y, barWidth, segH);
      yOffset += segH;
    });

    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    const name = d.name.length > 10 ? d.name.slice(0, 9) + '..' : d.name;
    ctx.save();
    ctx.translate(x + barWidth / 2, padding.top + chartH + 12);
    ctx.rotate(Math.PI / 4);
    ctx.fillText(name, 0, 0);
    ctx.restore();
  });

  // Legend
  const legendX = padding.left;
  const legendY = h - 10;
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  let lx = legendX;
  segments.forEach((seg) => {
    ctx.fillStyle = seg.color;
    ctx.fillRect(lx, legendY - 10, 12, 12);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillText(seg.label, lx + 16, legendY);
    lx += 90;
  });
}

function ChartCanvas({ draw, width, height }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (canvasRef.current) {
      draw(canvasRef.current);
    }
  }, [draw]);

  return <canvas ref={canvasRef} width={width} height={height} style={{ width: '100%', maxWidth: width, background: '#1f2937', borderRadius: 8 }} />;
}

export default function Reports() {
  const [statusDist, setStatusDist] = useState([]);
  const [priorityDist, setPriorityDist] = useState([]);
  const [tasksOverTime, setTasksOverTime] = useState([]);
  const [teamWorkload, setTeamWorkload] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.getReportStatusDistribution(),
      api.getReportPriorityDistribution(),
      api.getReportTasksOverTime(),
      api.getReportTeamWorkload(),
    ])
      .then(([statusRes, priorityRes, timeRes, workloadRes]) => {
        setStatusDist(statusRes.data);
        setPriorityDist(priorityRes.data);
        setTasksOverTime(timeRes.data);
        setTeamWorkload(workloadRes.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const drawStatus = useCallback(
    (canvas) => {
      const data = statusDist.map((d) => ({ label: d.status, count: d.count }));
      drawPieChart(canvas, data, STATUS_COLORS);
    },
    [statusDist]
  );

  const drawPriority = useCallback(
    (canvas) => {
      const data = priorityDist.map((d) => ({ label: d.priority, count: d.count }));
      drawPieChart(canvas, data, PRIORITY_COLORS);
    },
    [priorityDist]
  );

  const drawTimeline = useCallback(
    (canvas) => {
      const data = tasksOverTime.map((d) => ({ label: d.date, count: d.count }));
      drawBarChart(canvas, data, '#3b82f6');
    },
    [tasksOverTime]
  );

  const drawWorkload = useCallback(
    (canvas) => {
      drawStackedBarChart(canvas, teamWorkload);
    },
    [teamWorkload]
  );

  if (loading) return <div>Loading reports...</div>;
  if (error) return <div className="error-msg">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Reports</h1>
      </div>
      <div className="grid-2">
        <div className="stat-card">
          <h3 style={{ marginBottom: 12, color: '#e5e7eb' }}>Tasks by Status</h3>
          <ChartCanvas draw={drawStatus} width={420} height={240} />
        </div>
        <div className="stat-card">
          <h3 style={{ marginBottom: 12, color: '#e5e7eb' }}>Tasks by Priority</h3>
          <ChartCanvas draw={drawPriority} width={420} height={240} />
        </div>
      </div>
      <div style={{ marginTop: 20 }}>
        <div className="stat-card">
          <h3 style={{ marginBottom: 12, color: '#e5e7eb' }}>Tasks Created (Last 30 Days)</h3>
          <ChartCanvas draw={drawTimeline} width={800} height={300} />
        </div>
      </div>
      <div style={{ marginTop: 20 }}>
        <div className="stat-card">
          <h3 style={{ marginBottom: 12, color: '#e5e7eb' }}>Team Workload</h3>
          <ChartCanvas draw={drawWorkload} width={800} height={320} />
        </div>
      </div>
    </div>
  );
}
