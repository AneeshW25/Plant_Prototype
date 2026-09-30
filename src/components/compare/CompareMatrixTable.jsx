import React from 'react';
import { Link } from 'react-router-dom';
import { X, ArrowRight } from 'lucide-react';
import GlossaryTooltip from '../detail/GlossaryTooltip';

export default function CompareMatrixTable({
  selectedPlants = [],
  availablePlants = [],
  allTraitSections = [],
  onSelectPlant,
  onRemovePlant
}) {
  return (
    <div className="matrix-table-card">
      {/* Table Header Action Bar */}
      <div className="matrix-top-bar">
        <span className="matrix-count-info">
          Comparing <strong className="highlight-count">{selectedPlants.length}</strong> botanical species
        </span>

        {/* Add another plant dropdown */}
        {availablePlants.length > 0 && (
          <div className="add-plant-select-wrapper">
            <span className="add-plant-label">+ Add another plant:</span>
            <select
              value=""
              onChange={(e) => onSelectPlant(e.target.value)}
              className="add-plant-select"
              aria-label="Add another plant to matrix"
            >
              <option value="" disabled>-- Select plant to add --</option>
              {availablePlants.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.commonName})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Horizontal Scroll Table Container */}
      <div className="matrix-table-scroll-container">
        <table className="comparison-matrix-table">
          <thead>
            <tr>
              <th className="sticky-corner-cell">
                Trait / Attribute
              </th>
              {selectedPlants.map((plant, idx) => (
                <th key={plant.id} className="sticky-header-cell">
                  <div className="th-top-row">
                    <span className="family-tag">{plant.classification?.family}</span>
                    <button
                      onClick={() => onRemovePlant(plant.id)}
                      title="Remove plant from matrix"
                      className="btn-remove-column"
                      aria-label={`Remove ${plant.name} from comparison`}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="th-swap-select-wrapper">
                    <select
                      value={plant.id}
                      onChange={(e) => onSelectPlant(e.target.value, idx)}
                      className="swap-slot-select"
                      aria-label={`Swap column ${idx + 1}`}
                    >
                      <option value={plant.id}>{plant.name}</option>
                      {availablePlants.map(ap => (
                        <option key={ap.id} value={ap.id}>Swap with: {ap.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="th-common-name">
                    <strong>Common:</strong> {plant.commonName || 'N/A'}
                  </div>

                  {plant.sanskritName && plant.sanskritName !== ' - ' && (
                    <div className="th-sanskrit-name">
                      Sanskrit: {plant.sanskritName}
                    </div>
                  )}

                  <Link
                    to={`/plant/${plant.slug}`}
                    className="th-profile-link"
                  >
                    View Full Profile <ArrowRight size={14} />
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Classification Row */}
            <tr className="matrix-row even-row">
              <td className="sticky-trait-cell">
                Taxonomic Classification
              </td>
              {selectedPlants.map(plant => (
                <td key={plant.id} className="matrix-val-cell">
                  <div><strong>Genus:</strong> <em>{plant.classification?.genus}</em></div>
                  <div><strong>Species:</strong> <em>{plant.classification?.species}</em></div>
                </td>
              ))}
            </tr>

            {/* Phenology Row */}
            <tr className="matrix-row odd-row">
              <td className="sticky-trait-cell accent-cell">
                Phenology Schedule
              </td>
              {selectedPlants.map(plant => (
                <td key={plant.id} className="matrix-val-cell">
                  <div>🌸 <strong>Flowering:</strong> {plant.floweringSeason || 'N/A'}</div>
                  <div>🍇 <strong>Fruiting:</strong> {plant.fruitingSeason || 'N/A'}</div>
                </td>
              ))}
            </tr>

            {/* Morphological Organ Rows */}
            {allTraitSections.map(organKey => (
              <tr key={organKey} className="matrix-row">
                <td className="sticky-trait-cell organ-key-title">
                  {organKey}
                </td>
                {selectedPlants.map(plant => {
                  const organData = plant.traits?.[organKey];
                  if (!organData) {
                    return (
                      <td key={plant.id} className="matrix-val-cell empty-cell">
                        No recorded data
                      </td>
                    );
                  }
                  return (
                    <td key={plant.id} className="matrix-val-cell">
                      <ul className="trait-list-bullets">
                        {Object.entries(organData).map(([k, v]) => (
                          <li key={k}>
                            <strong>{k}:</strong> <GlossaryTooltip text={v} organKey={organ.toLowerCase()} traitName={k} />
                          </li>
                        ))}
                      </ul>
                    </td>
                  );
                })}
              </tr>
            ))}

            {/* Synonyms Row */}
            <tr className="matrix-row even-row">
              <td className="sticky-trait-cell">
                Synonyms & Basionyms
              </td>
              {selectedPlants.map(plant => (
                <td key={plant.id} className="matrix-val-cell">
                  {plant.synonyms && plant.synonyms.length > 0 ? (
                    <ul className="trait-list-bullets">
                      {plant.synonyms.map((syn, i) => {
                        const name = typeof syn === 'object' ? syn.name : syn;
                        return <li key={i} style={{ fontStyle: 'italic' }}>{name}</li>;
                      })}
                    </ul>
                  ) : (
                    <span className="empty-cell">None listed</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Etymology Row */}
            <tr className="matrix-row odd-row">
              <td className="sticky-trait-cell accent-cell">
                Etymology & Naming
              </td>
              {selectedPlants.map(plant => (
                <td key={plant.id} className="matrix-val-cell etymology-text">
                  <GlossaryTooltip text={plant.etymology || 'N/A'} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
