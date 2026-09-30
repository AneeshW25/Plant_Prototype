import React from 'react';
import { Link } from 'react-router-dom';
import { X, ArrowRight } from 'lucide-react';
import GlossaryTooltip from '../detail/GlossaryTooltip';

export default function CompareMatrixTable({
  selectedPlants = [],
  availablePlants = [],
  allTraitSections = [],
  rowFilter = '',
  onSelectPlant,
  onRemovePlant
}) {
  // Filter helper for row search query
  const matchesRowFilter = (label = '', ...values) => {
    if (!rowFilter || !rowFilter.trim()) return true;
    const q = rowFilter.toLowerCase().trim();
    if (label.toLowerCase().includes(q)) return true;
    return values.some(v => v && String(v).toLowerCase().includes(q));
  };

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-lg)', boxShadow: '0 20px 50px rgba(0,0,0,0.5)', overflow: 'hidden' }}>
      {/* Controls Bar */}
      <div style={{ padding: '1rem 1.5rem', background: 'var(--header-bg)', borderBottom: '1px solid var(--table-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Comparing <strong style={{ color: 'var(--primary-light)' }}>{selectedPlants.length}</strong> species
          </span>
        </div>

        {/* Add More Plants Dropdown */}
        {availablePlants.length > 0 && selectedPlants.length < 4 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>+ Add another plant:</span>
            <select
              value=""
              onChange={(e) => onSelectPlant(e.target.value)}
              style={{
                padding: '0.45rem 0.85rem',
                background: 'var(--modal-bg)',
                border: '1px solid var(--border-glass)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-main)',
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
              aria-label="Add another plant"
            >
              <option value="" disabled>-- Select plant to add --</option>
              {availablePlants.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.commonName || p.classification?.family})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Matrix Scroll Table */}
      <div style={{ overflowX: 'auto', padding: '1.5rem' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', minWidth: `${250 + selectedPlants.length * 300}px` }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--table-border)' }}>
              <th style={{ width: '220px', textAlign: 'left', padding: '1rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontSize: '0.78rem', fontFamily: 'var(--font-mono)' }}>
                Trait / Attribute
              </th>
              {selectedPlants.map((plant, idx) => (
                <th key={plant.id} style={{ width: '300px', textAlign: 'left', padding: '1rem', verticalAlign: 'top', borderLeft: '1px solid var(--table-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <span className="family-tag" style={{ position: 'static' }}>{plant.classification?.family}</span>
                    
                    {/* Remove button */}
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                      <button
                        onClick={() => onRemovePlant(plant.id)}
                        title="Remove from matrix"
                        aria-label={`Remove ${plant.name}`}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          padding: '2px'
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  <div style={{ marginBottom: '0.5rem' }}>
                    <select
                      value={plant.id}
                      onChange={(e) => onSelectPlant(e.target.value, idx)}
                      style={{
                        width: '100%',
                        background: 'transparent',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '4px',
                        color: 'var(--primary-light)',
                        fontFamily: 'var(--font-heading)',
                        fontSize: '0.95rem',
                        fontWeight: 600,
                        padding: '0.2rem 0.4rem',
                        cursor: 'pointer'
                      }}
                      aria-label={`Swap ${plant.name}`}
                    >
                      <option value={plant.id}>{plant.name}</option>
                      {availablePlants.map(ap => (
                        <option key={ap.id} value={ap.id}>Swap with: {ap.name}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    <strong>Common:</strong> {plant.commonName}
                  </div>

                  {plant.sanskritName && plant.sanskritName !== ' - ' && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--accent-teal)', fontWeight: 500, marginTop: '0.25rem' }}>
                      Sanskrit: {plant.sanskritName}
                    </div>
                  )}

                  <Link
                    to={`/plant/${encodeURIComponent(plant.slug || plant.id)}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      marginTop: '0.75rem',
                      fontSize: '0.82rem',
                      color: 'var(--primary)',
                      textDecoration: 'none',
                      fontWeight: 600
                    }}
                  >
                    View Full Taxonomy Profile <ArrowRight size={14} />
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Classification Row */}
            {matchesRowFilter('Classification', ...selectedPlants.map(p => `${p.classification?.genus} ${p.classification?.species}`)) && (
              <tr style={{ background: 'var(--table-row-even)', borderBottom: '1px solid var(--table-border)' }}>
                <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--primary-light)' }}>
                  Classification
                </td>
                {selectedPlants.map(plant => (
                  <td key={plant.id} style={{ padding: '0.85rem 1rem', borderLeft: '1px solid var(--table-border)' }}>
                    <div><strong>Genus:</strong> <em>{plant.classification?.genus}</em></div>
                    <div><strong>Species:</strong> <em>{plant.classification?.species}</em></div>
                  </td>
                ))}
              </tr>
            )}

            {/* Phenology Row */}
            {matchesRowFilter('Phenology', ...selectedPlants.map(p => `${p.floweringSeason} ${p.fruitingSeason}`)) && (
              <tr style={{ borderBottom: '1px solid var(--table-border)' }}>
                <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--accent-teal)' }}>
                  Phenology (Flowering/Fruiting)
                </td>
                {selectedPlants.map(plant => (
                  <td key={plant.id} style={{ padding: '0.85rem 1rem', borderLeft: '1px solid var(--table-border)' }}>
                    <div><strong>Flowering:</strong> {plant.floweringSeason || 'N/A'}</div>
                    <div><strong>Fruiting:</strong> {plant.fruitingSeason || 'N/A'}</div>
                  </td>
                ))}
              </tr>
            )}

            {/* Morphological Organ Rows */}
            {allTraitSections.map(organKey => {
              const allValuesForOrgan = selectedPlants.flatMap(p => {
                const organData = p.traits?.[organKey];
                return organData ? Object.entries(organData).map(([k, v]) => `${k} ${v}`) : [];
              });
              if (!matchesRowFilter(organKey, ...allValuesForOrgan)) return null;

              return (
                <tr key={organKey} style={{ borderBottom: '1px solid var(--table-border)' }}>
                  <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--text-main)', verticalAlign: 'top' }}>
                    <GlossaryTooltip text={organKey} />
                  </td>
                  {selectedPlants.map(plant => {
                    const organData = plant.traits?.[organKey];
                    if (!organData) {
                      return (
                        <td key={plant.id} style={{ padding: '0.85rem 1rem', borderLeft: '1px solid var(--table-border)', color: 'var(--text-dim)', fontStyle: 'italic' }}>
                          No recorded data
                        </td>
                      );
                    }
                    return (
                      <td key={plant.id} style={{ padding: '0.85rem 1rem', borderLeft: '1px solid var(--table-border)', verticalAlign: 'top' }}>
                        <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-muted)' }}>
                          {Object.entries(organData).map(([k, v]) => (
                            <li key={k} style={{ marginBottom: '0.3rem' }}>
                              <strong style={{ color: 'var(--text-main)' }}>
                                <GlossaryTooltip text={k} />:
                              </strong>{' '}
                              <GlossaryTooltip text={String(v)} />
                            </li>
                          ))}
                        </ul>
                      </td>
                    );
                  })}
                </tr>
              );
            })}

            {/* Synonyms Row */}
            {matchesRowFilter('Synonyms', ...selectedPlants.flatMap(p => p.synonyms || [])) && (
              <tr style={{ background: 'var(--table-row-even)', borderBottom: '1px solid var(--table-border)' }}>
                <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--text-main)', verticalAlign: 'top' }}>
                  Synonyms & Basionyms
                </td>
                {selectedPlants.map(plant => (
                  <td key={plant.id} style={{ padding: '0.85rem 1rem', borderLeft: '1px solid var(--table-border)', fontSize: '0.85rem', color: 'var(--text-muted)', verticalAlign: 'top' }}>
                    {plant.synonyms && plant.synonyms.length > 0 ? (
                      <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                        {plant.synonyms.map((syn, i) => {
                          const name = typeof syn === 'object' ? syn.name : syn;
                          return <li key={i} style={{ fontStyle: 'italic' }}>{name}</li>;
                        })}
                      </ul>
                    ) : (
                      <span style={{ color: 'var(--text-dim)' }}>None listed</span>
                    )}
                  </td>
                ))}
              </tr>
            )}

            {/* Etymology Row */}
            {matchesRowFilter('Etymology', ...selectedPlants.map(p => p.etymology || '')) && (
              <tr style={{ borderBottom: '1px solid var(--table-border)' }}>
                <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--accent)', verticalAlign: 'top' }}>
                  Etymology & Naming
                </td>
                {selectedPlants.map(plant => (
                  <td key={plant.id} style={{ padding: '0.85rem 1rem', borderLeft: '1px solid var(--table-border)', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5, verticalAlign: 'top' }}>
                    {plant.etymology || 'N/A'}
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
