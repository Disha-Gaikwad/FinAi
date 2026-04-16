import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import { formatCurrency, GOAL_CATEGORIES } from '../utils/helpers';
import './Goals.css';

export default function GoalsPage() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [contributing, setContributing] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/goals');
      setGoals(res.data.goals);
    } catch { toast.error('Failed to load goals'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const deleteGoal = async (id) => {
    if (!window.confirm('Delete this goal?')) return;
    try {
      await api.delete(`/goals/${id}`);
      setGoals(p => p.filter(g => g._id !== id));
      toast.success('Goal deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const contribute = async (id, amount) => {
    try {
      const res = await api.post(`/goals/${id}/contribute`, { amount });
      setGoals(p => p.map(g => g._id === id ? res.data.goal : g));
      toast.success(`₹${amount} added to goal! 🎉`);
      setContributing(null);
    } catch { toast.error('Failed to contribute'); }
  };

  const activeGoals = goals.filter(g => g.status === 'active');
  const completedGoals = goals.filter(g => g.status === 'completed');

  return (
    <div className="goals-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Goals</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>
            Set targets, track progress, achieve dreams
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ New Goal</button>
      </div>

      {loading ? (
        <div style={{ padding: 48, textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto' }} />
        </div>
      ) : (
        <>
          {activeGoals.length === 0 && completedGoals.length === 0 ? (
            <div className="card empty-state">
              <span className="empty-icon">🎯</span>
              <h3>No goals yet</h3>
              <p style={{ color: 'var(--text-muted)', maxWidth: 300 }}>
                Set your first savings goal — whether it's a new phone, laptop, or emergency fund.
              </p>
              <button className="btn btn-primary" onClick={() => setShowAdd(true)}>Create your first goal</button>
            </div>
          ) : (
            <>
              {activeGoals.length > 0 && (
                <section>
                  <h2 className="section-title" style={{ marginBottom: 14 }}>Active Goals</h2>
                  <div className="goals-grid">
                    {activeGoals.map(goal => (
                      <GoalCard key={goal._id} goal={goal}
                        onDelete={deleteGoal}
                        onContribute={() => setContributing(goal)}
                      />
                    ))}
                  </div>
                </section>
              )}

              {completedGoals.length > 0 && (
                <section>
                  <h2 className="section-title" style={{ marginBottom: 14 }}>🏆 Completed</h2>
                  <div className="goals-grid">
                    {completedGoals.map(goal => (
                      <GoalCard key={goal._id} goal={goal} completed
                        onDelete={deleteGoal}
                        onContribute={() => {}}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}

      {showAdd && <AddGoalModal onClose={() => setShowAdd(false)} onSaved={load} />}
      {contributing && (
        <ContributeModal
          goal={contributing}
          onClose={() => setContributing(null)}
          onContribute={contribute}
        />
      )}
    </div>
  );
}

function GoalCard({ goal, completed, onDelete, onContribute }) {
  const pct = goal.progressPercent ?? Math.min(Math.round((goal.savedAmount / goal.targetAmount) * 100), 100);
  const remaining = goal.remainingAmount ?? Math.max(goal.targetAmount - goal.savedAmount, 0);

  const daysLeft = goal.deadline
    ? Math.ceil((new Date(goal.deadline) - new Date()) / 86400000)
    : null;

  const catEmoji = GOAL_CATEGORIES.find(c => c.value === goal.category)?.emoji || '🎯';

  return (
    <div className={`goal-card card ${completed ? 'completed' : ''}`}>
      {completed && <div className="completed-badge">✅ Achieved!</div>}

      <div className="goal-card-header">
        <div className="goal-emoji">{goal.emoji || catEmoji}</div>
        <div className="goal-info">
          <h3 className="goal-title">{goal.title}</h3>
          {goal.description && <p className="goal-desc">{goal.description}</p>}
        </div>
      </div>

      <div className="goal-amounts">
        <div>
          <span className="goal-amount-label">Saved</span>
          <span className="goal-amount-value" style={{ color: 'var(--green)' }}>
            {formatCurrency(goal.savedAmount)}
          </span>
        </div>
        <div style={{ textAlign: 'center' }}>
          <span className="goal-amount-label">Target</span>
          <span className="goal-amount-value">{formatCurrency(goal.targetAmount)}</span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span className="goal-amount-label">Remaining</span>
          <span className="goal-amount-value" style={{ color: 'var(--red)' }}>
            {formatCurrency(remaining)}
          </span>
        </div>
      </div>

      <div className="goal-progress">
        <div className="flex justify-between" style={{ marginBottom: 6, fontSize: '0.75rem' }}>
          <span style={{ color: 'var(--text-muted)' }}>Progress</span>
          <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{pct}%</span>
        </div>
        <div className="progress-bar" style={{ height: 8 }}>
          <div className="progress-fill"
            style={{
              width: `${pct}%`,
              background: completed
                ? 'linear-gradient(90deg, var(--green), var(--blue))'
                : 'linear-gradient(90deg, var(--accent-primary), var(--blue))',
            }}
          />
        </div>
      </div>

      {goal.monthlySavingsRequired > 0 && !completed && (
        <div className="goal-monthly-tip">
          💡 Save {formatCurrency(goal.monthlySavingsRequired)}/month to reach your goal
          {daysLeft !== null && daysLeft > 0 && ` in ${daysLeft} days`}
        </div>
      )}

      {goal.aiSuggestions && (
        <div className="goal-ai-tip">
          <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>🤖 AI Tip:</span>
          <p>{goal.aiSuggestions}</p>
        </div>
      )}

      {!completed && (
        <div className="goal-actions">
          <button className="btn btn-primary btn-sm" onClick={onContribute}>
            + Add Money
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => onDelete(goal._id)}>
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

function AddGoalModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    title: '', description: '', targetAmount: '', savedAmount: '',
    category: 'gadget', emoji: '🎯', deadline: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/goals', {
        ...form,
        targetAmount: parseFloat(form.targetAmount),
        savedAmount: parseFloat(form.savedAmount) || 0,
      });
      toast.success('Goal created! 🎯');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create goal');
    } finally {
      setLoading(false);
    }
  };

  const EMOJIS = ['🎯', '📱', '💻', '✈️', '🚗', '🎓', '🏠', '🎮', '📷', '💰', '🛡️', '✨'];

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal card">
        <div className="modal-header">
          <h2>Create New Goal</h2>
          <button className="btn btn-ghost" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="input-group">
            <label className="input-label">Pick an Emoji</label>
            <div className="emoji-picker">
              {EMOJIS.map(em => (
                <button key={em} type="button"
                  className={`emoji-btn ${form.emoji === em ? 'active' : ''}`}
                  onClick={() => setForm(p => ({ ...p, emoji: em }))}>
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Goal Title</label>
            <input className="input" name="title" placeholder="e.g. Buy a Samsung phone"
              value={form.title} onChange={handleChange} required />
          </div>

          <div className="input-group">
            <label className="input-label">Description (optional)</label>
            <input className="input" name="description" placeholder="Why do you want this?"
              value={form.description} onChange={handleChange} />
          </div>

          <div className="grid-2">
            <div className="input-group">
              <label className="input-label">Target Amount (₹)</label>
              <input className="input" name="targetAmount" type="number" min="1"
                placeholder="e.g. 50000" value={form.targetAmount} onChange={handleChange} required />
            </div>
            <div className="input-group">
              <label className="input-label">Already Saved (₹)</label>
              <input className="input" name="savedAmount" type="number" min="0"
                placeholder="0" value={form.savedAmount} onChange={handleChange} />
            </div>
          </div>

          <div className="grid-2">
            <div className="input-group">
              <label className="input-label">Category</label>
              <select className="input select" name="category" value={form.category} onChange={handleChange}>
                {GOAL_CATEGORIES.map(c => (
                  <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Deadline (optional)</label>
              <input className="input" name="deadline" type="date" value={form.deadline} onChange={handleChange} />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" /> Creating...</> : 'Create Goal 🎯'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ContributeModal({ goal, onClose, onContribute }) {
  const [amount, setAmount] = useState('');
  const remaining = goal.targetAmount - goal.savedAmount;
  const QUICK = [500, 1000, 2000, 5000].filter(a => a <= remaining);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal card" style={{ maxWidth: 360 }}>
        <div className="modal-header">
          <h2>{goal.emoji} Add to Goal</h2>
          <button className="btn btn-ghost" onClick={onClose}>✕</button>
        </div>

        <div className="modal-form">
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            <strong>{goal.title}</strong> — {formatCurrency(remaining)} remaining
          </p>

          {QUICK.length > 0 && (
            <div className="quick-amounts">
              {QUICK.map(q => (
                <button key={q} type="button" className="btn btn-secondary btn-sm"
                  onClick={() => setAmount(String(q))}>
                  ₹{q.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          )}

          <div className="input-group">
            <label className="input-label">Amount (₹)</label>
            <input className="input" type="number" min="1" max={remaining}
              placeholder="Enter amount" value={amount}
              onChange={e => setAmount(e.target.value)} autoFocus />
          </div>

          <div className="modal-actions">
            <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary"
              disabled={!amount || parseFloat(amount) <= 0}
              onClick={() => onContribute(goal._id, parseFloat(amount))}>
              Add ₹{amount || 0}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
