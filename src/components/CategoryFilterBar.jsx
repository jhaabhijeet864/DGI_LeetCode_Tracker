import React from 'react';
import { Sparkles, Flame, Cpu, Landmark, ShoppingBag, Globe, Gamepad2, Grid } from 'lucide-react';

const CATEGORIES = [
  { id: 'All', label: 'All Companies', icon: Grid },
  { id: 'FAANG / MAANG', label: 'FAANG / MAANG', icon: Flame },
  { id: 'Big Tech', label: 'Big Tech', icon: Cpu },
  { id: 'Quant & High-Frequency', label: 'Quant & HFT', icon: Sparkles },
  { id: 'Fintech & Payments', label: 'Fintech & Banking', icon: Landmark },
  { id: 'E-Commerce & Food Tech', label: 'E-Commerce', icon: ShoppingBag },
  { id: 'Indian Tech & Global Services', label: 'Indian Tech / Services', icon: Globe },
  { id: 'AI & Gaming', label: 'AI & Gaming', icon: Gamepad2 }
];

export function CategoryFilterBar({ activeCategory, onSelectCategory, counts }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      overflowX: 'auto',
      paddingBottom: '0.5rem',
      scrollbarWidth: 'none',
      msOverflowStyle: 'none'
    }}>
      {CATEGORIES.map(cat => {
        const Icon = cat.icon;
        const isActive = activeCategory === cat.id;
        const count = counts[cat.id] || 0;

        return (
          <button
            key={cat.id}
            onClick={() => onSelectCategory(cat.id)}
            className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'}`}
            style={{
              padding: '0.45rem 0.9rem',
              fontSize: '0.8rem',
              whiteSpace: 'nowrap',
              borderRadius: 'var(--radius-full)'
            }}
          >
            <Icon size={14} />
            <span>{cat.label}</span>
            <span style={{
              fontSize: '0.7rem',
              opacity: isActive ? 0.9 : 0.6,
              background: isActive ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.08)',
              padding: '0.1rem 0.4rem',
              borderRadius: '999px',
              marginLeft: '0.2rem'
            }}>
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
