import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Leaf, Layers } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

export default function Header({ compareCount = 0, onOpenCompare }) {
  const location = useLocation();

  return (
    <header>
      <div className="nav-container">
        <Link to="/" className="brand">
          <div className="brand-icon">
            <Leaf size={22} color="var(--icon-brand-color)" />
          </div>
          <div>
            <span>FloraIndex</span>
            <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--primary-light)', fontWeight: 400, letterSpacing: '0.5px' }}>
              Botanical Taxonomy Portal
            </span>
          </div>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <nav style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
            <Link
              to="/"
              style={{
                color: location.pathname === '/' ? 'var(--primary-light)' : 'var(--text-muted)',
                textDecoration: 'none',
                fontWeight: 600,
                fontSize: '0.9rem',
                transition: 'color 0.2s ease'
              }}
            >
              Catalog
            </Link>

            <Link
              to="/compare"
              style={{
                color: location.pathname === '/compare' ? 'var(--accent-teal)' : 'var(--text-muted)',
                textDecoration: 'none',
                fontWeight: 600,
                fontSize: '0.9rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '20px',
                background: location.pathname === '/compare' || compareCount > 0 ? 'rgba(20, 184, 166, 0.12)' : 'transparent',
                border: compareCount > 0 ? '1px solid rgba(20, 184, 166, 0.35)' : '1px solid transparent',
                transition: 'all 0.2s ease'
              }}
            >
              <Layers size={16} color={location.pathname === '/compare' || compareCount > 0 ? 'var(--accent-teal)' : 'currentColor'} />
              <span>Compare</span>
              {compareCount > 0 && (
                <span 
                  style={{
                    background: 'var(--accent-teal)',
                    color: 'var(--bg-dark)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    borderRadius: '10px',
                    padding: '0.1rem 0.45rem',
                    marginLeft: '0.2rem'
                  }}
                >
                  {compareCount}
                </span>
              )}
            </Link>
          </nav>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
