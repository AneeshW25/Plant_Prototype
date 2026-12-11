import React from 'react';
import { X, Filter } from 'lucide-react';
import { extractAllPlantImages, handleImageError } from '../../services/plantService';
import { isPlantOpenable } from '../../utils/taxonomy';

export default function CompareSearchPanel({
  selectedPlants = [],
  availablePlants = [],
  rowFilter = '',
  setRowFilter,
  onSelectPlant,
  onRemovePlant
}) {
  const MAX_COMPARE = 4;
  const canAddMore = selectedPlants.length < MAX_COMPARE;

  return (
    <section className="compare-compact-bar">
      <div className="compact-bar-inner">
        {/* Left: Species Tag List */}
        <div className="compact-species-list">
          <span className="compact-label">Comparing:</span>
          {selectedPlants.map((plant) => {
            const imgs = extractAllPlantImages(plant);
            const thumb = imgs.find(img => (img.organ || '').toLowerCase() === 'habit')?.url || imgs[0]?.url;
            return (
              <div key={plant.id} className="compact-species-chip">
                {thumb && (
                  <img
                    src={thumb}
                    alt=""
                    style={{ width: '18px', height: '18px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                    onError={handleImageError}
                  />
                )}
                <span className="chip-family">{plant.classification?.family}</span>
                <span className="chip-name"><em>{plant.name}</em></span>
                {plant.commonName && <span className="chip-common">({plant.commonName})</span>}
                <button
                  type="button"
                  onClick={() => onRemovePlant(plant.id)}
                  className="chip-remove-btn"
                  title={`Remove ${plant.name}`}
                  aria-label={`Remove ${plant.name}`}
                >
                  <X size={13} />
                </button>
              </div>
            );
          })}

          {/* Quick Add Dropdown */}
          {canAddMore && availablePlants.length > 0 && (
            <div className="compact-add-wrapper">
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    onSelectPlant(e.target.value);
                  }
                }}
                className="compact-add-select"
                aria-label="Add plant species to comparison"
              >
                <option value="" disabled>+ Add Species to Compare...</option>
                {availablePlants.map(ap => (
                  <option key={ap.id} value={ap.id} disabled={!isPlantOpenable(ap)}>
                    {ap.name} ({ap.commonName || ap.classification?.family})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Right: Trait Row Filter */}
        {selectedPlants.length >= 2 && (
          <div className="compact-filter-wrapper">
            <div className="filter-field-inner">
              <Filter className="field-filter-icon" size={15} />
              <input
                id="matrix-row-filter"
                type="text"
                placeholder="Filter traits (e.g. corolla, margin, leaf)..."
                value={rowFilter}
                onChange={(e) => setRowFilter && setRowFilter(e.target.value)}
                className="compact-filter-input"
                aria-label="Filter trait rows"
              />
              {rowFilter && (
                <button
                  type="button"
                  onClick={() => setRowFilter && setRowFilter('')}
                  className="field-clear-btn"
                  aria-label="Clear trait filter"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
