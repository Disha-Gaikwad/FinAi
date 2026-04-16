import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import { formatCurrency, formatRelative, CATEGORY_ICONS, CATEGORY_OPTIONS, getCurrentMonthYear, MONTHS } from '../utils/helpers';
import './Expenses.css';

const TYPE_OPTIONS = [
  { value: 'expense', label: '💸 Expense', color: 'var(--red)' },
  { value: 'saving', label: '💰 Saving', color: 'var(--green)' },
  { value: 'income', label: '📈 Income', color: 'var(--blue)' },
];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showSMS, setShowSMS] = useState(false);
  const [filter, setFilter] = useState({ ...getCurrentMonthYear(), category: '', type: '' });
  const [stats, setStats] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ ...filter, limit: 100 }).toString();
      const [expRes, catRes] = await Promise.all([
        api.get(`/expenses?${params}`),
        api.get(`/expenses/stats/categories?month=${filter.month}&year=${filter.year}`),
      ]);
      setExpenses(expRes.data.expenses);
      setStats(catRes.data.stats);
    } catch { toast.error('Failed to load expenses'); }
    finally { setLoading(false); }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const deleteExpense = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    try {
      await api.delete(`/expenses/${id}`);
      setExpenses(p => p.filter(e => e._id !== id));
      toast.success('Deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const totalExpense = expenses.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const totalSaving = expenses.filter(e => e.type === 'saving').reduce((s, e) => s + e.amount, 0);
  const totalIncome = expenses.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);

  return (
    <div className="expenses-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Expenses</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>
            Track and manage your spending
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={() => setShowSMS(true)}>
            📱 Import SMS
          </button>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            + Add Entry
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="expense-summary">
        <div className="summary-chip" style={{ borderColor: 'rgba(255,90,126,0.3)', background: 'rgba(255,90,126,0.08)' }}>
          <span style={{ color: 'var(--red)', fontSize: '0.75rem', fontWeight: 600 }}>SPENT</span>
          <span style={{ color: 'var(--red)', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.1rem' }}>
            {formatCurrency(totalExpense)}
          </span>
        </div>
        <div className="summary-chip" style={{ borderColor: 'rgba(0,229,160,0.3)', background: 'rgba(0,229,160,0.08)' }}>
          <span style={{ color: 'var(--green)', fontSize: '0.75rem', fontWeight: 600 }}>SAVED</span>
          <span style={{ color: 'var(--green)', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.1rem' }}>
            {formatCurrency(totalSaving)}
          </span>
        </div>
        <div className="summary-chip" style={{ borderColor: 'rgba(79,195,247,0.3)', background: 'rgba(79,195,247,0.08)' }}>
          <span style={{ color: 'var(--blue)', fontSize: '0.75rem', fontWeight: 600 }}>INCOME</span>
          <span style={{ color: 'var(--blue)', fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.1rem' }}>
            {formatCurrency(totalIncome)}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="expense-filters card">
        <select className="input select" style={{ width: 130 }} value={filter.month}
          onChange={e => setFilter(p => ({ ...p, month: e.target.value }))}>
          {MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>{m}</option>
          ))}
        </select>
        <select className="input select" style={{ width: 100 }} value={filter.year}
          onChange={e => setFilter(p => ({ ...p, year: e.target.value }))}>
          {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <select className="input select" style={{ width: 140 }} value={filter.category}
          onChange={e => setFilter(p => ({ ...p, category: e.target.value }))}>
          <option value="">All categories</option>
          {CATEGORY_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <select className="input select" style={{ width: 120 }} value={filter.type}
          onChange={e => setFilter(p => ({ ...p, type: e.target.value }))}>
          <option value="">All types</option>
          {TYPE_OPTIONS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card expenses-table-card">
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto' }} />
          </div>
        ) : expenses.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">📭</span>
            <p style={{ color: 'var(--text-muted)' }}>No entries found for this period</p>
            <button className="btn btn-primary" onClick={() => setShowAdd(true)}>Add your first entry</button>
          </div>
        ) : (
          <div className="expenses-list">
            {expenses.map(exp => (
              <ExpenseRow key={exp._id} expense={exp} onDelete={deleteExpense} />
            ))}
          </div>
        )}
      </div>

      {showAdd && <AddExpenseModal onClose={() => setShowAdd(false)} onSaved={load} />}
      {showSMS && <SMSImportModal onClose={() => setShowSMS(false)} onSaved={load} />}
    </div>
  );
}

function ExpenseRow({ expense, onDelete }) {
  const typeColors = { expense: 'var(--red)', saving: 'var(--green)', income: 'var(--blue)' };
  return (
    <div className="expense-row">
      <div className="expense-cat-icon">
        {CATEGORY_ICONS[expense.category] || '📦'}
      </div>
      <div className="expense-details">
        <span className="expense-title">{expense.title}</span>
        <div className="expense-meta">
          <span className="badge badge-purple" style={{ fontSize: '0.68rem' }}>{expense.category}</span>
          {expense.source === 'sms' && <span className="badge badge-blue" style={{ fontSize: '0.68rem' }}>SMS</span>}
          {expense.behaviorTags?.includes('weekend') && <span className="badge badge-yellow" style={{ fontSize: '0.68rem' }}>weekend</span>}
          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{formatRelative(expense.date)}</span>
        </div>
      </div>
      <div className="expense-right">
        <span className="expense-amount" style={{ color: typeColors[expense.type] }}>
          {expense.type === 'expense' ? '−' : '+'}{formatCurrency(expense.amount)}
        </span>
        <button className="btn btn-ghost btn-sm delete-btn" onClick={() => onDelete(expense._id)}>
          🗑
        </button>
      </div>
    </div>
  );
}

function AddExpenseModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    title: '', amount: '', category: 'food', type: 'expense',
    date: new Date().toISOString().split('T')[0], notes: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/expenses', { ...form, amount: parseFloat(form.amount) });
      toast.success('Entry added! ✅');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal card">
        <div className="modal-header">
          <h2>Add New Entry</h2>
          <button className="btn btn-ghost" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Type selector */}
          <div className="type-tabs">
            {TYPE_OPTIONS.map(t => (
              <button key={t.value} type="button"
                className={`type-tab ${form.type === t.value ? 'active' : ''}`}
                style={form.type === t.value ? { borderColor: t.color, color: t.color, background: `${t.color}15` } : {}}
                onClick={() => setForm(p => ({ ...p, type: t.value }))}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="input-group">
            <label className="input-label">Title</label>
            <input className="input" name="title" placeholder="e.g. Lunch at mess"
              value={form.title} onChange={handleChange} required />
          </div>

          <div className="grid-2">
            <div className="input-group">
              <label className="input-label">Amount (₹)</label>
              <input className="input" name="amount" type="number" min="0"
                placeholder="0" value={form.amount} onChange={handleChange} required />
            </div>
            <div className="input-group">
              <label className="input-label">Category</label>
              <select className="input select" name="category" value={form.category} onChange={handleChange}>
                {CATEGORY_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Date</label>
            <input className="input" name="date" type="date" value={form.date} onChange={handleChange} />
          </div>

          <div className="input-group">
            <label className="input-label">Notes (optional)</label>
            <input className="input" name="notes" placeholder="Any additional notes"
              value={form.notes} onChange={handleChange} />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" /> Saving...</> : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SMSImportModal({ onClose, onSaved }) {
  const [smsText, setSmsText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleParse = async () => {
    if (!smsText.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await api.post('/sms/parse', { smsText });
      setResult(res.data);
      if (res.data.isTransaction) {
        toast.success('Transaction imported from SMS! ✅');
        onSaved();
      } else {
        toast('This doesn\'t look like a transaction SMS', { icon: 'ℹ️' });
      }
    } catch {
      toast.error('Failed to parse SMS');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal card">
        <div className="modal-header">
          <h2>📱 Import from SMS</h2>
          <button className="btn btn-ghost" onClick={onClose}>✕</button>
        </div>

        <div className="modal-form">
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: 16 }}>
            Paste a bank/UPI transaction SMS below. Our AI will extract the transaction details automatically.
          </p>

          <div className="input-group">
            <label className="input-label">SMS Text</label>
            <textarea className="input" rows={5}
              placeholder="e.g. Your a/c XXXXXXXX debited ₹500.00 on 12-Mar for UPI/Swiggy. Avl bal: ₹3,230.00"
              value={smsText} onChange={e => setSmsText(e.target.value)}
              style={{ resize: 'vertical', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}
            />
          </div>

          {result?.expense && (
            <div className="sms-result">
              <span style={{ color: 'var(--green)', fontWeight: 600 }}>✅ Imported:</span>
              <span>{result.expense.title} — {formatCurrency(result.expense.amount)}</span>
              <span className="badge badge-purple">{result.expense.category}</span>
            </div>
          )}

          <div className="modal-actions">
            <button className="btn btn-secondary" onClick={onClose}>Close</button>
            <button className="btn btn-primary" onClick={handleParse} disabled={loading || !smsText.trim()}>
              {loading ? <><span className="spinner" /> Parsing...</> : '🤖 Parse SMS'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
