import React from 'react';
import { extractAllPlantImages, handleImageError } from '../../services/plantService';
import { isPlantOpenable } from '../../utils/taxonomy';

export default function CompareEmptyState({
  allPlants = [],
  selectedIds = [],
  selectedPlants = [],
  onSelectPlant,
  onApplyPreset
}) {
  return (
    <section className="compare-empty-text-card">
      <div className="empty-text-header">
        <h2 className="empty-text-title">Select Species for Comparison</h2>
        <p className="empty-text-desc">
          Choose at least two plant species below to view their side-by-side textual morphological and taxonomic traits.
        </p>
      </div>

      {/* Direct Selection Dropdown Controls */}
      <div className="empty-selectors-row">
        <div className="selector-field-box">
          <label className="selector-field-label">Species 1</label>
          <select
            value={selectedIds[0] || ''}
            onChange={(e) => onSelectPlant(e.target.value, 0)}
            className="textual-select-input"
            aria-label="Select first plant for comparison"
          >
            <option value="" disabled>-- Select First Species --</option>
            {allPlants.map(p => (
              <option key={p.id} value={p.id} disabled={selectedIds[1] === p.id || !isPlantOpenable(p)}>
                {p.name} ({p.commonName || p.classification?.family})
              </option>
            ))}
          </select>
          {selectedPlants[0] && (() => {
            const imgs = extractAllPlantImages(selectedPlants[0]);
            const thumb = imgs.find(img => (img.organ || '').toLowerCase() === 'habit')?.url || imgs[0]?.url;
            return (
              <div className="selector-current-info" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.5rem' }}>
                {thumb && (
                  <img
                    src={thumb}
                    alt={selectedPlants[0].name}
                    style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--border-glass)', flexShrink: 0 }}
                    onError={handleImageError}
                  />
                )}
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--primary-light)' }}><em>{selectedPlants[0].name}</em></div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{selectedPlants[0].commonName || selectedPlants[0].classification?.family}</div>
                </div>
              </div>
            );
          })()}
        </div>

        <div className="selector-vs-text">vs</div>

        <div className="selector-field-box">
          <label className="selector-field-label">Species 2</label>
          <select
            value={selectedIds[1] || ''}
            onChange={(e) => onSelectPlant(e.target.value, 1)}
            className="textual-select-input"
            aria-label="Select second plant for comparison"
          >
            <option value="" disabled>-- Select Second Species --</option>
            {allPlants.map(p => (
              <option key={p.id} value={p.id} disabled={selectedIds[0] === p.id || !isPlantOpenable(p)}>
                {p.name} ({p.commonName || p.classification?.family})
              </option>
            ))}
          </select>
          {selectedPlants[1] && (() => {
            const imgs = extractAllPlantImages(selectedPlants[1]);
            const thumb = imgs.find(img => (img.organ || '').toLowerCase() === 'habit')?.url || imgs[0]?.url;
            return (
              <div className="selector-current-info" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.5rem' }}>
                {thumb && (
                  <img
                    src={thumb}
                    alt={selectedPlants[1].name}
                    style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--border-glass)', flexShrink: 0 }}
                    onError={handleImageError}
                  />
                )}
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--primary-light)' }}><em>{selectedPlants[1].name}</em></div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{selectedPlants[1].commonName || selectedPlants[1].classification?.family}</div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Textual Quick Pair Presets */}
      {allPlants.length >= 2 && (() => {
        const openablePair = allPlants.filter(isPlantOpenable).slice(0, 2);
        const otherPair = allPlants.filter(p => !isPlantOpenable(p)).slice(0, 2);
        const formatPairLabel = (p1, p2) =>
          `${p1.name.split(' ')[0]} ${p1.name.split(' ')[1] || ''} vs ${p2.name.split(' ')[0]} ${p2.name.split(' ')[1] || ''}`;

        return (
          <div className="empty-text-presets">
            <span className="presets-text-label">Quick Comparison Pairs:</span>
            <div className="presets-text-group">
              {otherPair.length === 2 && (
                <button
                  type="button"
                  className="btn-text-preset"
                  disabled
                  title="Comparison is currently available only for Amba and Kaju"
                >
                  {formatPairLabel(otherPair[0], otherPair[1])}
                </button>
              )}
              {openablePair.length === 2 && (
                <button
                  type="button"
                  className="btn-text-preset"
                  onClick={() => onApplyPreset(openablePair.map(p => p.id))}
                >
                  {formatPairLabel(openablePair[0], openablePair[1])}
                </button>
              )}
            </div>
          </div>
        );
      })()}
    </section>
  );
}
