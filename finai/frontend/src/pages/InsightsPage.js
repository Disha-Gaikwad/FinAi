import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import './Insights.css';

const SEVERITY_CONFIG = {
  info: { color: 'var(--blue)', bg: 'rgba(79,195,247,0.08)', border: 'rgba(79,195,247,0.25)', icon: 'ℹ️' },
  warning: { color: 'var(--yellow)', bg: 'rgba(255,209,102,0.08)', border: 'rgba(255,209,102,0.25)', icon: '⚠️' },
  success: { color: 'var(--green)', bg: 'rgba(0,229,160,0.08)', border: 'rgba(0,229,160,0.25)', icon: '✅' },
  danger: { color: 'var(--red)', bg: 'rgba(255,90,126,0.08)', border: 'rgba(255,90,126,0.25)', icon: '🚨' },
};

export default function InsightsPage() {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/insights');
      setInsights(res.data.insights);
    } catch { toast.error('Failed to load insights'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const generate = async () => {
    setGenerating(true);
    try {
      const res = await api.post('/insights/generate');
      setInsights(res.data.insights);
      toast.success('Fresh insights generated! 🧠');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate insights');
    } finally {
      setGenerating(false);
    }
  };

  const markRead = async (id) => {
    try {
      await api.put(`/insights/${id}/read`);
      setInsights(p => p.map(i => i._id === id ? { ...i, isRead: true } : i));
    } catch {}
  };

  const unread = insights.filter(i => !i.isRead).length;

  return (
    <div className="insights-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            🧠 Behavioral Insights
            {unread > 0 && <span className="badge badge-red" style={{ marginLeft: 10, verticalAlign: 'middle' }}>{unread} new</span>}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>
            AI-powered analysis of your spending patterns and behaviors
          </p>
        </div>
        <button className="btn btn-primary" onClick={generate} disabled={generating}>
          {generating ? <><span className="spinner" /> Analyzing...</> : '✨ Generate Insights'}
        </button>
      </div>

      {/* Behavior patterns explanation */}
      <div className="card patterns-card">
        <h3 style={{ fontWeight: 700, marginBottom: 12 }}>What we analyze</h3>
        <div className="patterns-grid">
          {PATTERNS.map(p => (
            <div key={p.label} className="pattern-item">
              <span className="pattern-icon">{p.icon}</span>
              <div>
                <span className="pattern-label">{p.label}</span>
                <p className="pattern-desc">{p.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Insights */}
      {loading ? (
        <div style={{ padding: 48, textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto' }} />
        </div>
      ) : insights.length === 0 ? (
        <div className="card empty-state">
          <span className="empty-icon">🔍</span>
          <h3>No insights yet</h3>
          <p style={{ color: 'var(--text-muted)', maxWidth: 360 }}>
            Add at least 3 expenses, then click "Generate Insights" to get AI-powered behavioral analysis.
          </p>
          <button className="btn btn-primary" onClick={generate} disabled={generating}>
            {generating ? 'Analyzing...' : '✨ Generate Now'}
          </button>
        </div>
      ) : (
        <div className="insights-grid">
          {insights.map(insight => (
            <InsightCard key={insight._id} insight={insight} onRead={markRead} />
          ))}
        </div>
      )}
    </div>
  );
}

function InsightCard({ insight, onRead }) {
  const cfg = SEVERITY_CONFIG[insight.severity] || SEVERITY_CONFIG.info;
  const typeIcons = {
    behavioral: '🧠', weekly: '📅', monthly: '📊',
    goal: '🎯', warning: '⚠️', achievement: '🏆',
  };

  return (
    <div
      className={`insight-card card ${!insight.isRead ? 'unread' : ''}`}
      style={{ borderColor: cfg.border, background: cfg.bg }}
      onClick={() => !insight.isRead && onRead(insight._id)}
    >
      <div className="insight-card-header">
        <div className="insight-type-badge">
          <span>{typeIcons[insight.type] || '💡'}</span>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {insight.type}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!insight.isRead && <span className="unread-dot" />}
          <span style={{ fontSize: '1.2rem' }}>{cfg.icon}</span>
        </div>
      </div>

      <h3 className="insight-title" style={{ color: cfg.color }}>{insight.title}</h3>
      <p className="insight-content">{insight.content}</p>

      {insight.relatedCategory && (
        <span className="badge badge-purple" style={{ alignSelf: 'flex-start', marginTop: 4 }}>
          #{insight.relatedCategory}
        </span>
      )}

      <span className="insight-time">
        {new Date(insight.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
      </span>
    </div>
  );
}

const PATTERNS = [
  { icon: '📅', label: 'Weekend Spending', desc: 'Detect spikes on Sat/Sun vs weekdays' },
  { icon: '😤', label: 'Stress Purchases', desc: 'Multiple small buys in short windows' },
  { icon: '👥', label: 'Peer Influence', desc: 'Social & entertainment spending clusters' },
  { icon: '🏆', label: 'Achievements', desc: 'Celebrate positive savings behavior' },
];
