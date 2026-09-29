import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Leaf, Layers } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

export default function Header({ compareCount = 0 }) {
  const location = useLocation();

  return (
    <header className="site-header">
      <div className="nav-container">
        <Link to="/" className="brand" aria-label="FloraIndex Botanical Portal Home">
          <div className="brand-icon">
            <Leaf size={22} color="var(--icon-brand-color)" />
          </div>
          <div className="brand-text-group">
            <span className="brand-title">FloraIndex</span>
            <span className="brand-subtitle">
              Botanical Taxonomy Portal
            </span>
          </div>
        </Link>

        <div className="nav-right-group">
          <nav className="site-nav" aria-label="Primary navigation">
            <Link
              to="/"
              className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
              aria-current={location.pathname === '/' ? 'page' : undefined}
            >
              Catalog
            </Link>

            <Link
              to="/compare"
              className={`nav-link nav-compare-link ${location.pathname === '/compare' || compareCount > 0 ? 'has-items' : ''} ${location.pathname === '/compare' ? 'active' : ''}`}
              aria-current={location.pathname === '/compare' ? 'page' : undefined}
              aria-label={`Compare plants matrix (${compareCount} selected)`}
            >
              <Layers size={16} className="nav-compare-icon" />
              <span>Compare</span>
              {compareCount > 0 && (
                <span className="nav-compare-badge">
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
