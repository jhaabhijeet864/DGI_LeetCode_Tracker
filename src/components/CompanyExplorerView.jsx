import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Building2 } from 'lucide-react';
import { CompanyCard } from './CompanyCard';
import { CategoryFilterBar } from './CategoryFilterBar';

export function CompanyExplorerView({ companies, solvedSet, problemsMap }) {
  const navigate = useNavigate();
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

  // Filter companies
  const filteredCompanies = useMemo(() => {
    return companies.filter(c => {
      const matchesSearch = !searchTerm || c.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCat = activeCategory === 'All' || c.categories.includes(activeCategory);
      return matchesSearch && matchesCat;
    });
  }, [companies, searchTerm, activeCategory]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Hero Section */}
      <section className="glass-card" style={{
        padding: '2rem 1.75rem',
        borderRadius: 'var(--radius-lg)'
      }}>
        <div style={{ maxWidth: '800px' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.25, marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>
            Company-Wise LeetCode DSA Questions
          </h1>

          <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: 1.5 }}>
            Curated questions asked by <strong>470+ tech companies</strong>, sorted by frequency and time windows.
          </p>

          {/* Search Input Bar */}
          <div style={{ position: 'relative', width: '100%', maxWidth: '550px' }}>
            <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search company (e.g. Google, Citadel, Meta, Amazon)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-search"
            />
          </div>
        </div>
      </section>

      {/* Category Filter Pills */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Companies
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Showing <strong>{filteredCompanies.length}</strong> of {companies.length}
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
        gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
        gap: '1.25rem'
      }}>
        {filteredCompanies.slice(0, displayCount).map(c => {
          let solvedInCompanyCount = 0;
          if (problemsMap && solvedSet && solvedSet.size > 0 && problemsMap[c.id]) {
            const allProblems = problemsMap[c.id].all || problemsMap[c.id].more_6m || problemsMap[c.id]['30d'] || [];
            allProblems.forEach(p => {
              if (p && p.id && solvedSet.has(p.id)) solvedInCompanyCount++;
            });
          }

          return (
            <CompanyCard
              key={c.id}
              company={c}
              onSelect={(comp) => navigate(`/company/${comp.id}`)}
              solvedInCompanyCount={solvedInCompanyCount}
            />
          );
        })}
      </div>

      {filteredCompanies.length === 0 && (
        <div className="glass-card" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
          <Building2 size={40} color="var(--text-dim)" style={{ marginBottom: '0.75rem' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.4rem' }}>
            No companies found
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            No company matching "{searchTerm}" was found in this category.
          </p>
        </div>
      )}

      {/* Pagination Load More */}
      {filteredCompanies.length > displayCount && (
        <div style={{ textAlign: 'center', marginTop: '1rem' }}>
          <button
            onClick={() => setDisplayCount(prev => prev + 24)}
            className="btn btn-secondary"
            style={{ padding: '0.65rem 2rem', fontSize: '0.9rem' }}
          >
            Load More Companies ({filteredCompanies.length - displayCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
