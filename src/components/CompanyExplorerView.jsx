import React, { useState, useMemo } from 'react';
import { Search, Flame, Sparkles, Building2, Layers, CheckCircle2 } from 'lucide-react';
import { CompanyCard } from './CompanyCard';
import { CategoryFilterBar } from './CategoryFilterBar';

export function CompanyExplorerView({ companies, onSelectCompany, solvedSet }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [displayCount, setDisplayCount] = useState(24);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts = { All: companies.length };
    companies.forEach(c => {
      c.categories.forEach(cat => {
        counts[cat] = (counts[cat] || 0) + 1;
      });
    });
    return counts;
  }, [companies]);

  // Solved counts per company lookup
  const solvedCountMap = useMemo(() => {
    const map = {};
    if (!solvedSet || solvedSet.size === 0) return map;
    
    // Check solved items in localStorage against company problem titles/ids if available
    // We count solved matching problem IDs
    return map;
  }, [solvedSet]);

  // Filter companies
  const filteredCompanies = useMemo(() => {
    return companies.filter(c => {
      const matchesSearch = !searchTerm || c.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCat = activeCategory === 'All' || c.categories.includes(activeCategory);
      return matchesSearch && matchesCat;
    });
  }, [companies, searchTerm, activeCategory]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Hero Section */}
      <section className="glass-card" style={{
        padding: '2.5rem 2rem',
        borderRadius: 'var(--radius-lg)',
        background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.95) 0%, rgba(31, 41, 55, 0.8) 100%)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          top: '-50px',
          right: '-50px',
          width: '300px',
          height: '300px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, rgba(0,0,0,0) 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ maxWidth: '800px', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <span className="badge badge-accent">
              <Sparkles size={13} /> Updated for 2025/2026 Interviews
            </span>
          </div>

          <h1 style={{ fontSize: '2.25rem', fontWeight: 800, color: '#ffffff', lineHeight: 1.2, marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>
            Crack Technical Interviews with <span style={{ color: '#818cf8' }}>Company-Wise DSA</span> Questions
          </h1>

          <p style={{ fontSize: '1rem', color: 'var(--text-muted)', marginBottom: '1.75rem', lineHeight: 1.6 }}>
            Explore curated lists of recent LeetCode questions asked by <strong>470+ top tech companies</strong>, Quant firms, and startups — sorted by asking frequency and time period.
          </p>

          {/* Search Input Bar */}
          <div style={{ position: 'relative', width: '100%', maxWidth: '600px' }}>
            <Search size={20} color="var(--text-muted)" style={{ position: 'absolute', left: '1.1rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search by company name (e.g. Google, Citadel, Meta, Amazon)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-search"
              style={{
                fontSize: '1rem',
                paddingLeft: '3rem',
                paddingTop: '0.9rem',
                paddingBottom: '0.9rem',
                borderRadius: 'var(--radius-md)',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)'
              }}
            />
          </div>
        </div>
      </section>

      {/* Category Filter Pills */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff' }}>
            Explore Companies
          </h2>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Showing <strong>{filteredCompanies.length}</strong> of {companies.length} companies
          </span>
        </div>

        <CategoryFilterBar 
          activeCategory={activeCategory}
          onSelectCategory={(cat) => {
            setActiveCategory(cat);
            setDisplayCount(24);
          }}
          counts={categoryCounts}
        />
      </div>

      {/* Company Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
        gap: '1.25rem'
      }}>
        {filteredCompanies.slice(0, displayCount).map(c => (
          <CompanyCard
            key={c.id}
            company={c}
            onSelect={onSelectCompany}
            solvedInCompanyCount={solvedCountMap[c.id] || 0}
          />
        ))}
      </div>

      {filteredCompanies.length === 0 && (
        <div className="glass-card" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
          <Building2 size={48} color="var(--text-dim)" style={{ marginBottom: '1rem' }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#ffffff', marginBottom: '0.5rem' }}>
            No companies found
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            No company matching "{searchTerm}" was found in the selected category.
          </p>
        </div>
      )}

      {/* Pagination Load More */}
      {filteredCompanies.length > displayCount && (
        <div style={{ textAlign: 'center', marginTop: '1rem' }}>
          <button
            onClick={() => setDisplayCount(prev => prev + 24)}
            className="btn btn-secondary"
            style={{ padding: '0.75rem 2.5rem', fontSize: '0.95rem' }}
          >
            Load More Companies ({filteredCompanies.length - displayCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
