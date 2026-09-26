import React from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Square, ArrowRight, Leaf, Sparkles } from 'lucide-react';

export default function PlantCard({ plant, isCompared = false, onToggleCompare, viewMode = 'grid' }) {
  const hasSanskrit = plant.sanskritName && plant.sanskritName !== ' - ';
  const traitCount = plant.traits ? Object.values(plant.traits).reduce((acc, obj) => acc + Object.keys(obj || {}).length, 0) : 0;

  if (viewMode === 'table') {
    return (
      <tr 
        style={{
          borderBottom: '1px solid var(--table-border)',
          background: isCompared ? 'rgba(20, 184, 166, 0.08)' : 'transparent',
          transition: 'background 0.2s ease'
        }}
      >
        {/* Checkbox / Compare Column */}
        <td style={{ padding: '0.85rem 1rem', width: '50px', textAlign: 'center' }}>
          {onToggleCompare && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare(plant);
              }}
              title={isCompared ? 'Remove from comparison' : 'Add to comparison'}
              style={{
                background: 'none',
                border: 'none',
                color: isCompared ? 'var(--accent-teal)' : 'var(--text-dim)',
                cursor: 'pointer',
                padding: '4px',
                display: 'inline-flex',
                alignItems: 'center'
              }}
            >
              {isCompared ? <CheckSquare size={18} /> : <Square size={18} />}
            </button>
          )}
        </td>

        {/* Scientific Name */}
        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle' }}>
          <Link 
            to={`/plant/${plant.slug}`}
            style={{ textDecoration: 'none', color: 'var(--primary-light)', fontWeight: 600, fontStyle: 'italic', fontSize: '1rem' }}
          >
            {plant.name}
          </Link>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
            {plant.classification?.family} • {plant.classification?.genus}
          </div>
        </td>

        {/* Common & Sanskrit Name */}
        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle' }}>
          <div style={{ color: 'var(--text-main)', fontSize: '0.92rem', fontWeight: 500 }}>
            {plant.commonName || 'N/A'}
          </div>
          {hasSanskrit && (
            <div style={{ fontSize: '0.82rem', color: 'var(--accent-teal)', marginTop: '2px' }}>
              <span style={{ fontSize: '0.74rem', opacity: 0.8, textTransform: 'uppercase', color: 'var(--text-dim)' }}>Sanskrit:</span> {plant.sanskritName}
            </div>
          )}
        </td>

        {/* Phenology */}
        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {plant.floweringSeason ? (
            <div>🌸 {plant.floweringSeason}</div>
          ) : (
            <span style={{ color: 'var(--text-dim)' }}>—</span>
          )}
        </td>

        {/* Recorded Traits */}
        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle' }}>
          <span className="badge-static" style={{ display: 'inline-flex' }}>
            <span className="badge-dot" /> {traitCount} Traits Recorded
          </span>
        </td>

        {/* Actions */}
        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', textAlign: 'right' }}>
          <Link
            to={`/plant/${plant.slug}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              color: 'var(--primary-light)',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.85rem',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              padding: '0.35rem 0.75rem',
              borderRadius: 'var(--radius-md)'
            }}
          >
            Profile <ArrowRight size={14} />
          </Link>
        </td>
      </tr>
    );
  }

  // Grid Card View Mode (default)
  return (
    <div className="plant-card-wrapper">
      <div className="plant-card text-only-card">
        <div className="card-content">
          <div className="card-header-bar">
            <span className="family-tag-badge">
              <Leaf size={13} /> {plant.classification?.family || 'Taxonomy'}
            </span>
          </div>

          <Link to={`/plant/${plant.slug}`} style={{ textDecoration: 'none' }}>
            <h3 className="scientific-title">{plant.name}</h3>
          </Link>

          <div className="sanskrit-title-wrapper">
            {hasSanskrit ? (
              <div className="sanskrit-title">
                <span className="lang-label">Sanskrit:</span> {plant.sanskritName}
              </div>
            ) : (
              <div className="sanskrit-title" style={{ visibility: 'hidden' }}>
                <span className="lang-label">Sanskrit:</span> &nbsp;
              </div>
            )}
          </div>

          <div className="common-title">
            <span className="lang-label">Common:</span> {plant.commonName}
          </div>

          <p className="card-description">
            {plant.description}
          </p>

          <div className="card-footer">
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
              <span className="trait-pill">
                {traitCount} Traits
              </span>
              {plant.floweringSeason && (
                <span 
                  className="trait-pill" 
                  title={`Flowering Season: ${plant.floweringSeason}`}
                  style={{ color: 'var(--accent-teal)', borderColor: 'rgba(20, 184, 166, 0.3)', padding: '0.15rem 0.5rem', fontSize: '0.74rem' }}
                >
                  🌸 Flowering
                </span>
              )}
            </div>

            <Link to={`/plant/${plant.slug}`} className="view-profile-btn" style={{ textDecoration: 'none' }}>
              View Record <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
