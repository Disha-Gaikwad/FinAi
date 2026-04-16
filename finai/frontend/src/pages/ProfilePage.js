import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import './Profile.css';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
  name: user?.name || '',
  monthlyBudget: user?.monthlyBudget || '',
  currency: user?.currency || 'INR',
  theme: user?.theme || 'dark',
});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm(p => ({ ...p, [e.target.name]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.put('/auth/profile', {
        ...form,
        monthlyBudget: parseFloat(form.monthlyBudget) || 0,
      });
      updateUser(res.data.user);
      toast.success('Profile updated! ✅');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-page">
      <h1 className="page-title" style={{ marginBottom: 24 }}>⚙️ Settings</h1>

      <div className="profile-grid">
        {/* Left: Stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Account Info */}
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Account</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="info-row">
                <span className="info-label">Email</span>
                <span className="info-value">{user?.email}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Member since</span>
                <span className="info-value">
                  {new Date(user?.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Settings form */}
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: 20 }}>Preferences</h3>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="input-group">
              <label className="input-label">Display Name</label>
              <input className="input" name="name" value={form.name} onChange={handleChange} required />
            </div>

            <div className="input-group">
              <label className="input-label">Monthly Budget (₹)</label>
              <input className="input" name="monthlyBudget" type="number" min="0"
                placeholder="e.g. 15000" value={form.monthlyBudget} onChange={handleChange} />
            </div>

            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">Currency</label>
                <select className="input select" name="currency" value={form.currency} onChange={handleChange}>
                  <option value="INR">₹ INR</option>
                  <option value="USD">$ USD</option>
                  <option value="EUR">€ EUR</option>
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">Theme</label>
                <select className="input select" name="theme" value={form.theme} onChange={handleChange}>
                  <option value="dark">🌙 Dark</option>
                  <option value="light">☀️ Light</option>
                </select>
              </div>
            </div>

            <div className="divider" />

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: 8 }}>
              {loading ? <><span className="spinner" /> Saving...</> : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
