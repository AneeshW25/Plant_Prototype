import React from 'react';
import { Link } from 'react-router-dom';
import { X, ArrowRight } from 'lucide-react';

function stripFigCitation(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/\s*\((?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+|[–-][0-9]+)*\)/gi, '')
    .replace(/\b(?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+|[–-][0-9]+)*\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/,\s*$/, '');
}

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

  const plantCount = Math.max(1, selectedPlants.length);
  // Guarantee exact 100% table width with proportional column distribution
  const categoryWidth = plantCount === 2 ? '15%' : plantCount === 3 ? '13%' : '12%';
  const traitWidth = plantCount === 2 ? '21%' : plantCount === 3 ? '17%' : '15%';
  const plantWidth = `${(100 - (parseFloat(categoryWidth) + parseFloat(traitWidth))) / plantCount}%`;

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-lg)', boxShadow: '0 20px 50px rgba(0,0,0,0.5)', overflow: 'hidden', width: '100%', boxSizing: 'border-box' }}>
      {/* Controls Bar */}
      <div style={{ padding: '0.85rem 1.25rem', background: 'var(--header-bg)', borderBottom: '1px solid var(--table-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Comparing <strong style={{ color: 'var(--primary-light)' }}>{selectedPlants.length}</strong> species
          </span>
        </div>

        {/* Add More Plants Dropdown */}
        {availablePlants.length > 0 && selectedPlants.length < 4 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>+ Add another plant:</span>
            <select
              value=""
              onChange={(e) => onSelectPlant(e.target.value)}
              style={{
                padding: '0.35rem 0.75rem',
                background: 'var(--modal-bg)',
                border: '1px solid var(--border-glass)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-main)',
                fontSize: '0.82rem',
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

      {/* Matrix Table Viewport - Fits 100% of Screen */}
      <div style={{ width: '100%', overflowX: 'auto', padding: 0, boxSizing: 'border-box' }}>
        <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <colgroup>
            <col style={{ width: categoryWidth }} />
            <col style={{ width: traitWidth }} />
            {selectedPlants.map(p => (
              <col key={p.id} style={{ width: plantWidth }} />
            ))}
          </colgroup>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--table-border)', background: 'var(--table-header-bg)' }}>
              <th style={{ textAlign: 'left', padding: '0.75rem 0.65rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', wordBreak: 'break-word' }}>
                Category
              </th>
              <th style={{ textAlign: 'left', padding: '0.75rem 0.65rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', borderLeft: '1px solid var(--table-border)', wordBreak: 'break-word' }}>
                Trait / Characteristic
              </th>
              {selectedPlants.map((plant, idx) => (
                <th key={plant.id} style={{ textAlign: 'left', padding: '0.75rem 0.65rem', verticalAlign: 'top', borderLeft: '1px solid var(--table-border)', wordBreak: 'break-word', overflow: 'hidden' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <span className="family-tag" style={{ position: 'static', fontSize: '0.72rem', padding: '2px 6px' }}>{plant.classification?.family}</span>
                    
                    {/* Remove button */}
                    <button
                      onClick={() => onRemovePlant(plant.id)}
                      title="Remove from matrix"
                      aria-label={`Remove ${plant.name}`}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '2px',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div style={{ marginBottom: '0.35rem' }}>
                    <select
                      value={plant.id}
                      onChange={(e) => onSelectPlant(e.target.value, idx)}
                      style={{
                        width: '100%',
                        maxWidth: '100%',
                        background: 'transparent',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '4px',
                        color: 'var(--primary-light)',
                        fontFamily: 'var(--font-heading)',
                        fontSize: '0.86rem',
                        fontWeight: 600,
                        padding: '0.2rem 0.35rem',
                        cursor: 'pointer',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                      aria-label={`Swap ${plant.name}`}
                    >
                      <option value={plant.id}>{plant.name}</option>
                      {availablePlants.map(ap => (
                        <option key={ap.id} value={ap.id}>Swap: {ap.name}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={plant.commonName}>
                    <strong>Common:</strong> {plant.commonName || 'N/A'}
                  </div>

                  {plant.sanskritName && plant.sanskritName !== ' - ' && (
                    <div style={{ fontSize: '0.76rem', color: 'var(--accent-teal)', fontWeight: 500, marginTop: '0.15rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      Sanskrit: {plant.sanskritName}
                    </div>
                  )}

                  <Link
                    to={`/plant/${encodeURIComponent(plant.slug || plant.id)}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      marginTop: '0.5rem',
                      fontSize: '0.76rem',
                      color: 'var(--primary)',
                      textDecoration: 'none',
                      fontWeight: 600
                    }}
                  >
                    View Profile <ArrowRight size={12} />
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Classification: Family, Genus, Species */}
            {(() => {
              const classificationRows = [
                { key: 'Family', label: 'Family', getVal: p => p.classification?.family },
                { key: 'Genus', label: 'Genus', getVal: p => p.classification?.genus ? <em>{p.classification.genus}</em> : null, rawVal: p => p.classification?.genus },
                { key: 'Species', label: 'Species', getVal: p => p.classification?.species ? <em>{p.classification.species}</em> : null, rawVal: p => p.classification?.species }
              ].filter(item => matchesRowFilter(`Classification ${item.label}`, ...selectedPlants.map(p => item.rawVal ? item.rawVal(p) : item.getVal(p))));

              if (classificationRows.length === 0) return null;

              return classificationRows.map((rowItem, idx) => (
                <tr key={`class-${rowItem.key}`} style={{ background: idx % 2 === 0 ? 'var(--table-row-even)' : 'transparent', borderBottom: '1px solid var(--table-border)' }}>
                  {idx === 0 && (
                    <td
                      rowSpan={classificationRows.length}
                      style={{
                        padding: '0.65rem 0.65rem',
                        fontWeight: 600,
                        color: 'var(--primary-light)',
                        verticalAlign: 'top',
                        borderRight: '1px solid var(--table-border)',
                        borderBottom: '1px solid var(--table-border)',
                        background: 'rgba(255, 255, 255, 0.02)',
                        wordBreak: 'break-word'
                      }}
                    >
                      <div style={{ color: 'var(--primary-light)', fontWeight: 600, fontSize: '0.84rem' }}>
                        Classification
                      </div>
                    </td>
                  )}
                  <td style={{ padding: '0.6rem 0.65rem', fontWeight: 500, color: 'var(--text-main)', borderRight: '1px solid var(--table-border)', borderLeft: '1px solid var(--table-border)', verticalAlign: 'top', fontSize: '0.82rem', wordBreak: 'break-word' }}>
                    {rowItem.label}
                  </td>
                  {selectedPlants.map(plant => (
                    <td key={plant.id} style={{ padding: '0.6rem 0.65rem', borderLeft: '1px solid var(--table-border)', verticalAlign: 'top', fontSize: '0.82rem', color: 'var(--text-muted)', wordBreak: 'break-word' }}>
                      {rowItem.getVal(plant) || <span style={{ opacity: 0.4 }}>—</span>}
                    </td>
                  ))}
                </tr>
              ));
            })()}

            {/* Phenology: Flowering & Fruiting */}
            {(() => {
              const phenoRows = [
                { key: 'Flowering', label: 'Flowering Season', getVal: p => p.floweringSeason },
                { key: 'Fruiting', label: 'Fruiting Season', getVal: p => p.fruitingSeason }
              ].filter(item => matchesRowFilter(`Phenology ${item.label}`, ...selectedPlants.map(p => item.getVal(p))));

              if (phenoRows.length === 0) return null;

              return phenoRows.map((rowItem, idx) => (
                <tr key={`pheno-${rowItem.key}`} style={{ background: idx % 2 === 0 ? 'var(--table-row-even)' : 'transparent', borderBottom: '1px solid var(--table-border)' }}>
                  {idx === 0 && (
                    <td
                      rowSpan={phenoRows.length}
                      style={{
                        padding: '0.65rem 0.65rem',
                        fontWeight: 600,
                        color: 'var(--accent-teal)',
                        verticalAlign: 'top',
                        borderRight: '1px solid var(--table-border)',
                        borderBottom: '1px solid var(--table-border)',
                        background: 'rgba(255, 255, 255, 0.02)',
                        wordBreak: 'break-word'
                      }}
                    >
                      <div style={{ color: 'var(--accent-teal)', fontWeight: 600, fontSize: '0.84rem' }}>
                        Phenology
                      </div>
                    </td>
                  )}
                  <td style={{ padding: '0.6rem 0.65rem', fontWeight: 500, color: 'var(--text-main)', borderRight: '1px solid var(--table-border)', borderLeft: '1px solid var(--table-border)', verticalAlign: 'top', fontSize: '0.82rem', wordBreak: 'break-word' }}>
                    {rowItem.label}
                  </td>
                  {selectedPlants.map(plant => (
                    <td key={plant.id} style={{ padding: '0.6rem 0.65rem', borderLeft: '1px solid var(--table-border)', verticalAlign: 'top', fontSize: '0.82rem', color: 'var(--text-muted)', wordBreak: 'break-word' }}>
                      {rowItem.getVal(plant) || <span style={{ opacity: 0.4 }}>—</span>}
                    </td>
                  ))}
                </tr>
              ));
            })()}

            {/* Morphological Organ & Specific Traits (Habit, Type of Stem, External Shape, etc.) */}
            {allTraitSections.map(organKey => {
              // Gather all unique trait keys for this organ across all selected plants
              const traitKeys = [];
              const seen = new Set();
              selectedPlants.forEach(plant => {
                const organData = plant.traits?.[organKey];
                if (organData) {
                  Object.keys(organData).forEach(k => {
                    if (!seen.has(k)) {
                      seen.add(k);
                      traitKeys.push(k);
                    }
                  });
                }
              });

              // Filter trait keys based on rowFilter
              const activeTraits = traitKeys.filter(traitKey => {
                const vals = selectedPlants.map(p => p.traits?.[organKey]?.[traitKey]);
                return matchesRowFilter(`${organKey} ${traitKey}`, ...vals);
              });

              if (activeTraits.length === 0) return null;

              return activeTraits.map((traitKey, idx) => (
                <tr key={`${organKey}-${traitKey}`} style={{ background: idx % 2 === 0 ? 'var(--table-row-even)' : 'transparent', borderBottom: '1px solid var(--table-border)' }}>
                  {idx === 0 && (
                    <td
                      rowSpan={activeTraits.length}
                      style={{
                        padding: '0.65rem 0.65rem',
                        fontWeight: 600,
                        verticalAlign: 'top',
                        borderRight: '1px solid var(--table-border)',
                        borderBottom: '1px solid var(--table-border)',
                        background: 'rgba(255, 255, 255, 0.02)',
                        wordBreak: 'break-word'
                      }}
                    >
                      <div style={{ position: 'sticky', top: '1rem' }}>
                        <div style={{ color: 'var(--primary-light)', fontWeight: 600, fontSize: '0.84rem' }}>
                          {organKey}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginTop: '0.2rem' }}>
                          {activeTraits.length} {activeTraits.length === 1 ? 'trait' : 'traits'}
                        </div>
                      </div>
                    </td>
                  )}
                  <td
                    style={{
                      padding: '0.6rem 0.65rem',
                      fontWeight: 500,
                      color: 'var(--text-main)',
                      borderRight: '1px solid var(--table-border)',
                      borderLeft: '1px solid var(--table-border)',
                      verticalAlign: 'top',
                      fontSize: '0.82rem',
                      wordBreak: 'break-word'
                    }}
                  >
                    {traitKey}
                  </td>
                  {selectedPlants.map(plant => {
                    const val = plant.traits?.[organKey]?.[traitKey];
                    const cleaned = val ? stripFigCitation(val) : null;
                    return (
                      <td
                        key={plant.id}
                        style={{
                          padding: '0.6rem 0.65rem',
                          borderLeft: '1px solid var(--table-border)',
                          verticalAlign: 'top',
                          fontSize: '0.82rem',
                          color: cleaned ? 'var(--text-muted)' : 'var(--text-dim)',
                          lineHeight: 1.45,
                          wordBreak: 'break-word'
                        }}
                      >
                        {cleaned ? <span>{cleaned}</span> : <span style={{ opacity: 0.4 }}>—</span>}
                      </td>
                    );
                  })}
                </tr>
              ));
            })}

            {/* Nomenclature: Synonyms & Etymology */}
            {(() => {
              const nomenRows = [
                {
                  key: 'synonyms',
                  label: 'Synonyms & Basionyms',
                  render: plant => plant.synonyms && plant.synonyms.length > 0 ? (
                    <ul style={{ margin: 0, paddingLeft: '1rem' }}>
                      {plant.synonyms.map((syn, i) => {
                        const name = typeof syn === 'object' ? syn.name : syn;
                        return <li key={i} style={{ fontStyle: 'italic', wordBreak: 'break-word' }}>{name}</li>;
                      })}
                    </ul>
                  ) : <span style={{ color: 'var(--text-dim)' }}>None listed</span>,
                  matches: () => matchesRowFilter('Nomenclature Synonyms', ...selectedPlants.flatMap(p => p.synonyms || []))
                },
                {
                  key: 'etymology',
                  label: 'Etymology & Naming',
                  render: plant => plant.etymology || 'N/A',
                  matches: () => matchesRowFilter('Nomenclature Etymology', ...selectedPlants.map(p => p.etymology || ''))
                }
              ].filter(r => r.matches());

              if (nomenRows.length === 0) return null;

              return nomenRows.map((rowItem, idx) => (
                <tr key={`nomen-${rowItem.key}`} style={{ background: idx % 2 === 0 ? 'var(--table-row-even)' : 'transparent', borderBottom: '1px solid var(--table-border)' }}>
                  {idx === 0 && (
                    <td
                      rowSpan={nomenRows.length}
                      style={{
                        padding: '0.65rem 0.65rem',
                        fontWeight: 600,
                        color: 'var(--accent)',
                        verticalAlign: 'top',
                        borderRight: '1px solid var(--table-border)',
                        borderBottom: '1px solid var(--table-border)',
                        background: 'rgba(255, 255, 255, 0.02)',
                        wordBreak: 'break-word'
                      }}
                    >
                      <div style={{ color: 'var(--accent)', fontWeight: 600, fontSize: '0.84rem' }}>
                        Nomenclature
                      </div>
                    </td>
                  )}
                  <td style={{ padding: '0.6rem 0.65rem', fontWeight: 500, color: 'var(--text-main)', borderRight: '1px solid var(--table-border)', borderLeft: '1px solid var(--table-border)', verticalAlign: 'top', fontSize: '0.82rem', wordBreak: 'break-word' }}>
                    {rowItem.label}
                  </td>
                  {selectedPlants.map(plant => (
                    <td key={plant.id} style={{ padding: '0.6rem 0.65rem', borderLeft: '1px solid var(--table-border)', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.45, verticalAlign: 'top', wordBreak: 'break-word' }}>
                      {rowItem.render(plant)}
                    </td>
                  ))}
                </tr>
              ));
            })()}
          </tbody>
        </table>
      </div>
    </div>
  );
}
