import React from 'react';
import { AlertCircle } from 'lucide-react';

export default function CompareEmptyState({
  allPlants = [],
  selectedIds = [],
  selectedPlants = [],
  onSelectPlant,
  onApplyPreset
}) {
  return (
    <div className="compare-empty-validation-card">
      <div className="validation-header">
        <div className="alert-icon-circle">
          <AlertCircle size={28} />
        </div>
        <div>
          <h3>At Least 2 Plants Required for Comparison</h3>
          <p>
            Currently you have {selectedPlants.length} plant{selectedPlants.length === 1 ? '' : 's'} selected. 
            Use the search box above or select at least 2 species below to build a side-by-side morphological matrix.
          </p>
        </div>
      </div>

      {/* Plant Selectors Slot Grid */}
      <div className="slots-grid">
        {/* Slot 1 */}
        <div className="slot-picker-card">
          <label className="slot-label">
            Plant Species #1
          </label>
          <select
            value={selectedIds[0] || ''}
            onChange={(e) => onSelectPlant(e.target.value, 0)}
            className="slot-select-input"
            aria-label="Select first plant species for comparison"
          >
            <option value="" disabled>-- Select First Plant --</option>
            {allPlants.map(p => (
              <option key={p.id} value={p.id} disabled={selectedIds[1] === p.id}>
                {p.name} ({p.commonName})
              </option>
            ))}
          </select>
          {selectedPlants[0] && (
            <div className="slot-selected-info">
              Selected: <strong>{selectedPlants[0].name}</strong>
            </div>
          )}
        </div>

        {/* Slot 2 */}
        <div className="slot-picker-card">
          <label className="slot-label">
            Plant Species #2
          </label>
          <select
            value={selectedIds[1] || ''}
            onChange={(e) => onSelectPlant(e.target.value, 1)}
            className="slot-select-input"
            aria-label="Select second plant species for comparison"
          >
            <option value="" disabled>-- Select Second Plant --</option>
            {allPlants.map(p => (
              <option key={p.id} value={p.id} disabled={selectedIds[0] === p.id}>
                {p.name} ({p.commonName})
              </option>
            ))}
          </select>
          {selectedPlants[1] && (
            <div className="slot-selected-info">
              Selected: <strong>{selectedPlants[1].name}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Quick Select Preset Buttons */}
      <div className="presets-footer">
        <span className="preset-label">Quick Pair Presets:</span>
        <div className="preset-buttons-group">
          {allPlants.length >= 2 && (
            <button
              onClick={() => onApplyPreset([allPlants[0].id, allPlants[1].id])}
              className="btn-preset-pill"
            >
              ⚡ Compare {allPlants[0].commonName || allPlants[0].name.split(' ')[0]} vs {allPlants[1].commonName || allPlants[1].name.split(' ')[0]}
            </button>
          )}
          {allPlants.length >= 4 && (
            <button
              onClick={() => onApplyPreset([allPlants[2].id, allPlants[3].id])}
              className="btn-preset-pill"
            >
              ⚡ Compare {allPlants[2].commonName || allPlants[2].name.split(' ')[0]} vs {allPlants[3].commonName || allPlants[3].name.split(' ')[0]}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
