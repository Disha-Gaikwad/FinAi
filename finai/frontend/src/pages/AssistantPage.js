import React, { useState, useRef, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import { formatCurrency } from '../utils/helpers';
import './Assistant.css';

const QUICK_PROMPTS = [
  "How can I save more money this month?",
  "I want to buy a Samsung Galaxy phone but it's expensive — what are alternatives?",
  "Analyze my spending habits",
  "Help me plan my budget for next month",
  "What's a good emergency fund amount for a student?",
  "I want a budget laptop for college. What should I buy?",
];

export default function AssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hey! I'm your FinAi assistant 👋\n\nI can help you understand your spending, find affordable alternatives to products, and achieve your financial goals. What's on your mind?",
      id: 'init',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAlternatives, setShowAlternatives] = useState(false);
  const [altProduct, setAltProduct] = useState('');
  const [altBudget, setAltBudget] = useState('');
  const [altResult, setAltResult] = useState(null);
  const [altLoading, setAltLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const userMsg = text || input.trim();
    if (!userMsg || loading) return;
    setInput('');

    const history = messages
      .filter(m => m.id !== 'init')
      .map(m => ({ role: m.role, content: m.content }));

    setMessages(p => [...p, { role: 'user', content: userMsg, id: Date.now() }]);
    setLoading(true);

    try {
      const res = await api.post('/assistant/chat', {
        message: userMsg,
        conversationHistory: history,
      });
      setMessages(p => [...p, { role: 'assistant', content: res.data.reply, id: Date.now() + 1 }]);
    } catch (err) {
      toast.error('Assistant unavailable');
      setMessages(p => [...p, {
        role: 'assistant',
        content: 'Sorry, I\'m temporarily unavailable. Please try again in a moment.',
        id: Date.now() + 1,
        error: true,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAlternatives = async () => {
    if (!altProduct.trim()) return;
    setAltLoading(true);
    setAltResult(null);
    try {
      const res = await api.post('/assistant/product-alternatives', {
        productName: altProduct,
        maxBudget: altBudget ? parseFloat(altBudget) : undefined,
      });
      setAltResult(res.data.data);
    } catch {
      toast.error('Failed to find alternatives');
    } finally {
      setAltLoading(false);
    }
  };

  return (
    <div className="assistant-page">
      <div className="assistant-header">
        <div>
          <h1 className="page-title">🤖 AI Assistant</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: 4 }}>
            Your personal finance companion, powered by Claude AI
          </p>
        </div>
        <button
          className={`btn ${showAlternatives ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setShowAlternatives(p => !p)}>
          🔍 Product Alternatives
        </button>
      </div>

      {/* Product Alternatives Panel */}
      {showAlternatives && (
        <div className="card alt-panel">
          <h3 style={{ marginBottom: 14, fontWeight: 700 }}>🛍️ Find Affordable Alternatives</h3>
          <div className="alt-inputs">
            <div className="input-group" style={{ flex: 2 }}>
              <label className="input-label">Product Name</label>
              <input className="input" placeholder="e.g. Samsung Galaxy S24, MacBook Pro..."
                value={altProduct} onChange={e => setAltProduct(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && fetchAlternatives()}
              />
            </div>
            <div className="input-group" style={{ flex: 1 }}>
              <label className="input-label">Your Budget (₹, optional)</label>
              <input className="input" type="number" placeholder="e.g. 30000"
                value={altBudget} onChange={e => setAltBudget(e.target.value)} />
            </div>
            <button className="btn btn-primary" style={{ alignSelf: 'flex-end' }}
              onClick={fetchAlternatives} disabled={altLoading || !altProduct.trim()}>
              {altLoading ? <><span className="spinner" /> Searching...</> : '🔍 Find'}
            </button>
          </div>

          {altResult && <AlternativesResult data={altResult} />}
        </div>
      )}

      {/* Chat */}
      <div className="chat-container card">
        <div className="chat-messages">
          {messages.map(msg => (
            <ChatBubble key={msg.id} message={msg} />
          ))}
          {loading && (
            <div className="chat-bubble assistant">
              <div className="bubble-avatar">🤖</div>
              <div className="bubble-content">
                <div className="typing-indicator">
                  <span /><span /><span />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick prompts */}
        <div className="quick-prompts">
          {QUICK_PROMPTS.map(p => (
            <button key={p} className="quick-prompt-btn" onClick={() => sendMessage(p)}>
              {p}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="chat-input-row">
          <input
            className="input chat-input"
            placeholder="Ask me anything about your finances..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            disabled={loading}
          />
          <button className="btn btn-primary send-btn"
            onClick={() => sendMessage()} disabled={loading || !input.trim()}>
            {loading ? <span className="spinner" /> : '→'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ChatBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`chat-bubble ${isUser ? 'user' : 'assistant'}`}>
      {!isUser && <div className="bubble-avatar">🤖</div>}
      <div className={`bubble-content ${isUser ? 'user-bubble' : 'assistant-bubble'} ${message.error ? 'error-bubble' : ''}`}>
        <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: '0.9rem' }}>
          {message.content}
        </p>
      </div>
      {isUser && <div className="bubble-avatar user-av">👤</div>}
    </div>
  );
}

function AlternativesResult({ data }) {
  if (data.error) return <p style={{ color: 'var(--red)', marginTop: 12 }}>{data.error}</p>;

  const tierColors = { budget: 'var(--green)', mid: 'var(--blue)', premium: 'var(--yellow)' };
  const tierLabels = { budget: '💚 Budget', mid: '💙 Mid-Range', premium: '⭐ Premium' };

  return (
    <div className="alt-result">
      {data.originalProduct && (
        <div className="original-product">
          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Original Product</span>
          <div className="flex justify-between items-center" style={{ marginTop: 4 }}>
            <span style={{ fontWeight: 600 }}>{data.originalProduct.name}</span>
            <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--red)', fontWeight: 700 }}>
              {data.originalProduct.priceDisplay || formatCurrency(data.originalProduct.price)}
            </span>
          </div>
        </div>
      )}

      <h4 style={{ margin: '16px 0 10px', color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        Alternatives
      </h4>

      <div className="alternatives-grid">
        {data.alternatives?.map((alt, i) => (
          <div key={i} className="alt-card" style={{ borderColor: `${tierColors[alt.tier]}33` }}>
            <div className="flex justify-between items-center" style={{ marginBottom: 8 }}>
              <span className="badge" style={{ background: `${tierColors[alt.tier]}22`, color: tierColors[alt.tier] }}>
                {tierLabels[alt.tier]}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: tierColors[alt.tier] }}>
                {alt.priceDisplay || formatCurrency(alt.price)}
              </span>
            </div>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 8 }}>{alt.name}</h4>
            {alt.pros?.length > 0 && (
              <ul className="alt-pros">
                {alt.pros.map((pro, j) => <li key={j}>✅ {pro}</li>)}
              </ul>
            )}
            {alt.cons?.length > 0 && (
              <ul className="alt-cons">
                {alt.cons.map((con, j) => <li key={j}>⚠️ {con}</li>)}
              </ul>
            )}
          </div>
        ))}
      </div>

      {data.recommendation && (
        <div className="alt-recommendation">
          <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>🤖 Recommendation:</span>
          <p style={{ marginTop: 6, color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.6 }}>
            {data.recommendation}
          </p>
        </div>
      )}

      {data.savingTip && (
        <div style={{ marginTop: 12, padding: 12, background: 'var(--green-muted)', borderRadius: 'var(--radius-md)', fontSize: '0.8rem', color: 'var(--green)' }}>
          💡 {data.savingTip}
        </div>
      )}
    </div>
  );
}
