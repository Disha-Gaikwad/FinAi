import React, { useState, useEffect } from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, Title, Tooltip, Legend,
} from 'chart.js';
import api from '../../utils/api';
import { MONTHS } from '../../utils/helpers';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function MonthlyChart({ year = new Date().getFullYear() }) {
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/expenses/stats/monthly?year=${year}`)
      .then(res => setStats(res.data.stats))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [year]);

  // Build month × type matrix
  const expenseByMonth = Array(12).fill(0);
  const savingByMonth = Array(12).fill(0);
  const incomeByMonth = Array(12).fill(0);

  stats.forEach(s => {
    const idx = s._id.month - 1;
    if (s._id.type === 'expense') expenseByMonth[idx] = s.total;
    if (s._id.type === 'saving') savingByMonth[idx] = s.total;
    if (s._id.type === 'income') incomeByMonth[idx] = s.total;
  });

  const data = {
    labels: MONTHS,
    datasets: [
      {
        label: 'Expenses',
        data: expenseByMonth,
        backgroundColor: 'rgba(255, 90, 126, 0.7)',
        borderRadius: 4,
        borderSkipped: false,
      },
      {
        label: 'Savings',
        data: savingByMonth,
        backgroundColor: 'rgba(0, 229, 160, 0.7)',
        borderRadius: 4,
        borderSkipped: false,
      },
      {
        label: 'Income',
        data: incomeByMonth,
        backgroundColor: 'rgba(79, 195, 247, 0.5)',
        borderRadius: 4,
        borderSkipped: false,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#9898bb',
          font: { family: 'Space Grotesk', size: 12 },
          boxWidth: 12,
          boxHeight: 12,
          borderRadius: 3,
        },
      },
      tooltip: {
        backgroundColor: '#16161f',
        borderColor: '#2a2a3d',
        borderWidth: 1,
        titleColor: '#f0f0ff',
        bodyColor: '#9898bb',
        callbacks: {
          label: ctx => ` ₹${ctx.raw.toLocaleString('en-IN')}`,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: '#5a5a7a', font: { family: 'Space Grotesk', size: 11 } },
        grid: { color: 'rgba(42,42,61,0.5)' },
      },
      y: {
        ticks: {
          color: '#5a5a7a',
          font: { family: 'DM Mono', size: 11 },
          callback: v => `₹${(v / 1000).toFixed(0)}k`,
        },
        grid: { color: 'rgba(42,42,61,0.5)' },
      },
    },
  };

  if (loading) return (
    <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner" />
    </div>
  );

  return (
    <div style={{ height: 220, position: 'relative' }}>
      <Bar data={data} options={options} />
    </div>
  );
}
