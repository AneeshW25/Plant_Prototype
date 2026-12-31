import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Leaf, Layers, BookOpen, BookMarked, Search, LogOut, LogIn, PlusCircle, Mail } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import TaxonomicSuggestionModal from './TaxonomicSuggestionModal';
import { useAuth } from '../context/AuthContext';
import { ROLE_DESCRIPTIONS } from '../utils/rbac';

export default function Header({ compareCount = 0 }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, userRole, isAuthenticated, isAdmin, canModify, canMail, logout } = useAuth();
  const [isSuggestModalOpen, setIsSuggestModalOpen] = useState(false);

  const handleQuickSearchClick = () => {
    if (location.pathname === '/') {
      const input = document.querySelector('.hero-search-input');
      if (input) {
        input.focus();
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else {
      navigate('/?focus=search');
    }
  };

  return (
    <header className="site-header">
      <div className="nav-container">
        {/* Brand Group */}
        <Link to="/" className="brand-link" aria-label="FloraIndex Botanical Portal Home">
          <div className="brand-icon-emblem">
            <Leaf size={20} className="brand-leaf-svg" />
            <div className="emblem-glow" />
          </div>

          <div className="brand-text-block">
            <div className="brand-title-row">
              <span className="brand-title">FloraIndex</span>
            </div>
            <span className="brand-subtitle">
              Taxonomy & Morphology Library
            </span>
          </div>
        </Link>

        {/* Center / Search Quick Trigger (Desktop) */}
        <div className="nav-center-search">
          <button
            type="button"
            className="nav-quick-search-btn"
            onClick={handleQuickSearchClick}
            aria-label="Search botanical species"
          >
            <Search size={14} className="search-quick-icon" />
            <span className="search-quick-placeholder">Search flora, Sanskrit, family...</span>
            <kbd className="nav-search-kbd">/</kbd>
          </button>
        </div>

        {/* Navigation & Controls on Right */}
        <div className="nav-right-group">
          <nav className="site-nav" aria-label="Primary navigation">
            <Link
              to="/"
              className={`nav-tab-link ${location.pathname === '/' ? 'active' : ''}`}
              aria-current={location.pathname === '/' ? 'page' : undefined}
            >
              <BookOpen size={16} className="nav-tab-icon" />
              <span>Catalog</span>
            </Link>

            <Link
              to="/compare"
              className={`nav-tab-link nav-compare-tab ${location.pathname === '/compare' ? 'active' : ''} ${compareCount > 0 ? 'has-items' : ''}`}
              aria-current={location.pathname === '/compare' ? 'page' : undefined}
              aria-label={`Compare plants matrix (${compareCount} selected)`}
            >
              <Layers size={16} className="nav-tab-icon" />
              <span>Compare</span>
              {compareCount > 0 && (
                <span className="nav-compare-pill">
                  {compareCount}
                </span>
              )}
            </Link>

            <Link
              to="/glossary"
              className={`nav-tab-link ${location.pathname === '/glossary' ? 'active' : ''}`}
              aria-current={location.pathname === '/glossary' ? 'page' : undefined}
              title="The Kew Plant Glossary (3,663 botanical terms)"
            >
              <BookMarked size={16} className="nav-tab-icon" />
              <span>Glossary</span>
            </Link>

            {canModify && (
              <Link
                to="/add-plant"
                className={`nav-tab-link nav-add-plant-tab ${location.pathname === '/add-plant' ? 'active' : ''}`}
                title="Admin Specimen Pipeline: Add or Modify Plant"
                aria-current={location.pathname === '/add-plant' ? 'page' : undefined}
              >
                <PlusCircle size={16} className="nav-tab-icon" style={{ color: 'var(--primary-light, #10b981)' }} />
                <span>Add Plant</span>
              </Link>
            )}

            {canMail && (
              <button
                type="button"
                className="nav-tab-link"
                onClick={() => setIsSuggestModalOpen(true)}
                title="Suggest new species, plant edits, or nomenclature changes via Gmail (taxonomy.rari@gmail.com)"
                aria-label="Suggest species or taxonomic changes"
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <Mail size={16} className="nav-tab-icon" style={{ color: 'var(--accent-teal, #14b8a6)' }} />
                <span>Suggest Species</span>
              </button>
            )}
          </nav>

          <div className="nav-divider" />

          {/* User Profile & Role / Sign Out */}
          {isAuthenticated ? (
            <div className="nav-user-profile-badge">
              {isAdmin && (
                <span className="user-role-tag admin" title={`Admin (${ROLE_DESCRIPTIONS.admin})`}>
                  Admin
                </span>
              )}
              {userRole && !isAdmin && (
                <span
                  className={`user-role-tag ${userRole.toLowerCase()}`}
                  title={ROLE_DESCRIPTIONS[userRole.toLowerCase()] || userRole}
                >
                  {userRole}
                </span>
              )}
              <span className="user-identifier-text" title={user?.identifier}>
                {user?.displayName || user?.identifier}
              </span>
              <button
                type="button"
                onClick={logout}
                className="nav-logout-btn"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut size={13} />
              </button>
            </div>
          ) : (
            <Link to="/login" className="nav-admin-login-btn" title="Sign In">
              <LogIn size={14} className="admin-login-icon" />
              <span>Sign In</span>
            </Link>
          )}

          {/* Theme Switcher */}
          <ThemeToggle />
        </div>
      </div>

      {canMail && (
        <TaxonomicSuggestionModal
          isOpen={isSuggestModalOpen}
          onClose={() => setIsSuggestModalOpen(false)}
          defaultType="add-species"
        />
      )}
    </header>
  );
}
