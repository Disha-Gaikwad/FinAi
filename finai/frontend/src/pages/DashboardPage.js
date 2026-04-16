import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { formatCurrency,  CATEGORY_ICONS, CATEGORY_COLORS } from '../utils/helpers';
import { Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, BarElement, Title,
} from 'chart.js';
import MonthlyChart from '../components/dashboard/MonthlyChart';
import './Dashboard.css';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data.dashboard);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <DashboardSkeleton />;
  if (!data) return null;

  const budgetUsed = data.budget > 0 ? Math.min((data.totalExpenses / data.budget) * 100, 100) : 0;
  const budgetColor = budgetUsed > 90 ? 'var(--red)' : budgetUsed > 70 ? 'var(--yellow)' : 'var(--green)';

  const donutData = {
    labels: data.categoryStats.map(c => c._id),
    datasets: [{
      data: data.categoryStats.map(c => c.total),
      backgroundColor: data.categoryStats.map(c => CATEGORY_COLORS[c._id] || '#9898bb'),
      borderWidth: 0,
      hoverOffset: 4,
    }],
  };

  const donutOptions = {
    responsive: true,
    cutout: '72%',
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ₹${ctx.raw.toLocaleString('en-IN')}`,
        },
      },
    },
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">
            Good {getGreeting()}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>
            Here's your financial overview for {new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/expenses')}>
          + Add Expense
        </button>
      </div>

      {/* Stats Row */}
      <div className="stats-grid">
        <StatCard
          label="Total Spent" value={formatCurrency(data.totalExpenses)}
          sub={data.budget > 0 ? `of ${formatCurrency(data.budget)} budget` : 'this month'}
          icon="💳" color="var(--red)"
          progress={budgetUsed} progressColor={budgetColor}
        />
        <StatCard
          label="Savings" value={formatCurrency(data.totalSavings)}
          sub={`${data.savingsRate}% savings rate`}
          icon="💰" color="var(--green)"
        />
        <StatCard
          label="Remaining" value={formatCurrency(Math.max(data.remaining, 0))}
          sub={`~${data.runway} days runway`}
          icon="📅" color="var(--blue)"
        />
      </div>

      {/* Charts + Goals */}
      <div className="dashboard-mid">
        {/* Category Donut */}
        <div className="card chart-card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="section-title">Spending by Category</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/expenses')}>
              View all
            </button>
          </div>
          {data.categoryStats.length > 0 ? (
            <div className="donut-container">
              <div className="donut-chart">
                <Doughnut data={donutData} options={donutOptions} />
                <div className="donut-center">
                  <span className="donut-total">{formatCurrency(data.totalExpenses)}</span>
                  <span className="donut-label">spent</span>
                </div>
              </div>
              <div className="category-legend">
                {data.categoryStats.map(c => (
                  <div key={c._id} className="legend-item">
                    <span className="legend-dot" style={{ background: CATEGORY_COLORS[c._id] }} />
                    <span className="legend-name">{CATEGORY_ICONS[c._id]} {c._id}</span>
                    <span className="legend-amount">{formatCurrency(c.total)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">📊</span>
              <p style={{ color: 'var(--text-muted)' }}>Add expenses to see category breakdown</p>
            </div>
          )}
        </div>

        {/* Goals */}
        <div className="card goals-card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="section-title">Active Goals</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/goals')}>
              Manage
            </button>
          </div>
          {data.activeGoals.length > 0 ? (
            <div className="goals-list">
              {data.activeGoals.map(goal => (
                <GoalMini key={goal._id} goal={goal} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">🎯</span>
              <p style={{ color: 'var(--text-muted)' }}>No active goals yet</p>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/goals')}>
                Set a goal
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Monthly Bar Chart */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="section-title">Monthly Overview {new Date().getFullYear()}</h3>
        </div>
        <MonthlyChart year={new Date().getFullYear()} />
      </div>

      {/* AI Insights */}
      {data.recentInsights.length > 0 && (
        <div className="card insights-preview">
          <div className="flex justify-between items-center mb-4">
            <h3 className="section-title">🧠 AI Insights</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/insights')}>
              See all
            </button>
          </div>
          <div className="insights-row">
            {data.recentInsights.map(insight => (
              <InsightChip key={insight._id} insight={insight} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, sub, icon, color, progress, progressColor }) {
  return (
    <div className="stat-card card">
      <div className="stat-icon" style={{ background: `${color}22` }}>{icon}</div>
      <div className="stat-body">
        <span className="stat-label">{label}</span>
        <span className="stat-value" style={{ color }}>{value}</span>
        <span className="stat-sub">{sub}</span>
      </div>
      {progress !== undefined && (
        <div className="progress-bar" style={{ marginTop: 12 }}>
          <div className="progress-fill" style={{ width: `${progress}%`, background: progressColor }} />
        </div>
      )}
    </div>
  );
}

function GoalMini({ goal }) {
  const pct = Math.min(Math.round((goal.savedAmount / goal.targetAmount) * 100), 100);
  const remaining = goal.targetAmount - goal.savedAmount;
  return (
    <div className="goal-mini">
      <div className="flex justify-between items-center mb-2">
        <span className="goal-mini-title">{goal.emoji} {goal.title}</span>
        <span className="badge badge-purple">{pct}%</span>
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${pct}%`, background: 'var(--accent-primary)' }} />
      </div>
      <div className="flex justify-between" style={{ marginTop: 6, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        <span>₹{goal.savedAmount.toLocaleString('en-IN')} saved</span>
        <span>₹{remaining.toLocaleString('en-IN')} to go</span>
      </div>
    </div>
  );
}

function InsightChip({ insight }) {
  const colors = { info: 'var(--blue)', warning: 'var(--yellow)', success: 'var(--green)', danger: 'var(--red)' };
  return (
    <div className="insight-chip" style={{ borderColor: `${colors[insight.severity]}33`, background: `${colors[insight.severity]}11` }}>
      <span className="insight-chip-title" style={{ color: colors[insight.severity] }}>{insight.title}</span>
      <p className="insight-chip-body">{insight.content}</p>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

function DashboardSkeleton() {
  return (
    <div className="dashboard-page">
      <div className="stats-grid">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card" style={{ height: 120 }}>
            <div className="skeleton" style={{ height: '100%', borderRadius: 12 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
