import React, { useState } from 'react';
import { UserCheck, Save, LogOut, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export function InstitutionalProfileView() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  // Simple state for the form
  const [name, setName] = useState(user?.name || '');
  const [branch, setBranch] = useState('Computer Science');
  const [designation, setDesignation] = useState(role === 'student' ? 'Student' : 'Assistant Professor');

  const handleSave = (e) => {
    e.preventDefault();
    // Logic to save profile (would connect to Supabase or API)
    alert("Profile saved successfully!");
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div style={{ maxWidth: '600px', margin: '2rem auto' }}>
      <div className="glass-card" style={{ padding: '2rem', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{
            width: '48px', height: '48px', borderRadius: '50%',
            background: 'var(--bg-secondary)', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            border: '1px solid var(--border-color)'
          }}>
            <UserCheck size={24} color="var(--text-main)" />
          </div>
          <div>
            <h2 style={{ margin: 0, color: 'var(--text-main)' }}>Institutional Profile</h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>Manage your basic academic details</p>
          </div>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-dim)' }}>
              Full Name
            </label>
            <input 
              type="text" 
              className="search-input" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-secondary)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-dim)' }}>
              Branch / Department
            </label>
            <input 
              type="text" 
              className="search-input" 
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-secondary)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-dim)' }}>
              Designation
            </label>
            <input 
              type="text" 
              className="search-input" 
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-secondary)' }}
            />
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1, padding: '0.75rem', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
              <Save size={16} /> Save Profile
            </button>
            <button type="button" onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.75rem 1.5rem', display: 'flex', justifyContent: 'center', gap: '0.5rem', color: '#ef4444', borderColor: '#ef4444' }}>
              <LogOut size={16} /> Sign Out
            </button>
          </div>

          <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'center' }}>
            <button type="button" onClick={() => navigate('/')} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', display: 'flex', justifyContent: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
              <ArrowLeft size={14} /> Back to Public Hub
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
