import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', monthlyBudget: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      await signup(form.name, form.email, form.password, Number(form.monthlyBudget) || 0);
      toast.success('Account created! Welcome to FinAi 🎉');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-orb auth-orb-3" />
      </div>

      <div className="auth-container">
        <div className="auth-brand">
          <span className="auth-logo">💸</span>
          <h1 className="auth-title">FinAi</h1>
          <p className="auth-subtitle">Stop wondering where your money went</p>
        </div>

        <div className="auth-card card">
          <h2 className="auth-heading">Create your account</h2>
          <p className="auth-desc">Join thousands of students tracking smarter</p>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="input-group">
              <label className="input-label">Your Name</label>
              <input className="input" type="text" name="name"
                placeholder="Arjun Sharma" value={form.name}
                onChange={handleChange} required autoFocus />
            </div>

            <div className="input-group">
              <label className="input-label">Email</label>
              <input className="input" type="email" name="email"
                placeholder="you@college.edu" value={form.email}
                onChange={handleChange} required />
            </div>

            <div className="input-group">
              <label className="input-label">Password</label>
              <input className="input" type="password" name="password"
                placeholder="Min. 6 characters" value={form.password}
                onChange={handleChange} required />
            </div>

            <div className="input-group">
              <label className="input-label">Monthly Budget (₹)</label>
              <input className="input" type="number" name="monthlyBudget"
                placeholder="e.g. 15000" value={form.monthlyBudget}
                onChange={handleChange} min="0" />
              <span className="budget-hint">Set your monthly spending limit (can change later)</span>
            </div>

            <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
              {loading ? <><span className="spinner" /> Creating account...</> : 'Get Started →'}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
