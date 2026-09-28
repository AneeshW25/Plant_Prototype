import React from 'react';
import { Link } from 'react-router-dom';

export default function PlantCard({ plant, isCompared = false, onToggleCompare }) {
  const rawSanskrit = (plant.sanskritName || '').trim();
  const sanskritVal = (rawSanskrit && rawSanskrit !== '-' && rawSanskrit !== '- ') ? rawSanskrit : '-';
  
  const rawCommon = (plant.commonName || '').trim();
  const commonVal = (rawCommon && rawCommon !== '-') ? rawCommon : '-';

  return (
    <div className="plant-card-wrapper">
      <div className="plant-card text-only-card">
        <div className="card-content">
          <Link to={`/plant/${plant.slug}`} style={{ textDecoration: 'none' }}>
            <h3 className="scientific-title">{plant.name}</h3>
          </Link>

          <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <div className="sanskrit-title">
              <span className="lang-label" style={{ color: 'var(--text-dim)', fontWeight: 600 }}>Sanskrit Name: </span>
              <span style={{ color: sanskritVal !== '-' ? 'var(--accent-teal)' : 'var(--text-dim)', fontStyle: sanskritVal !== '-' ? 'italic' : 'normal' }}>
                {sanskritVal}
              </span>
            </div>
            <div className="common-title">
              <span className="lang-label" style={{ color: 'var(--text-dim)', fontWeight: 600 }}>Common Name: </span>
              <span style={{ color: commonVal !== '-' ? 'var(--text-main)' : 'var(--text-dim)' }}>
                {commonVal}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
