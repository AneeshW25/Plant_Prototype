import React from 'react';
import { X, ArrowRight, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';

function stripFigCitation(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/\s*\((?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+|[–-][0-9]+)*\)/gi, '')
    .replace(/\b(?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+|[–-][0-9]+)*\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/,\s*$/, '');
}

export default function TraitComparer({ selectedPlants = [], onRemovePlant, onClearAll, onClose, isOpen }) {
  if (!isOpen) return null;

  // Organ trait keys to render in table comparison rows
  const traitOrgans = [
    'Stem',
    'Leaf',
    'Inflorescence',
    'Flower',
    'Calyx',
    'Corolla',
    'Androecium',
    'Gynoecium'
  ];

  return (
    <div 
      className="comparison-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 900,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '1.5rem',
        animation: 'fadeIn 0.25s ease'
      }}
    >
      <div 
        className="comparison-modal"
        style={{
          background: 'var(--modal-bg)',
          border: '1px solid var(--border-glass)',
          borderRadius: 'var(--radius-lg)',
          width: '100%',
          maxWidth: '1200px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 60px rgba(0,0,0,0.7)',
          overflow: 'hidden'
        }}
      >
        {/* Modal Header */}
        <div 
          style={{
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid var(--table-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--header-bg)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Layers color="var(--primary)" size={24} />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.35rem', fontFamily: 'var(--font-heading)', color: 'var(--text-main)' }}>
                Plant Trait Comparison Matrix
              </h2>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Comparing {selectedPlants.length} selected species side-by-side
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button
              onClick={onClearAll}
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                color: '#f87171',
                padding: '0.4rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                fontSize: '0.82rem',
                fontWeight: 600
              }}
            >
              Clear All
            </button>
            <button
              onClick={onClose}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid var(--border-glass)',
                color: 'var(--text-main)',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div 
          style={{
            overflowX: 'auto',
            overflowY: 'auto',
            padding: '1.5rem',
            flexGrow: 1
          }}
        >
          {selectedPlants.length < 2 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--text-muted)' }}>
              <Layers size={40} color="var(--accent-teal)" style={{ marginBottom: '1rem', opacity: 0.8 }} />
              <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>At least 2 plants required for comparison</h3>
              <p style={{ maxWidth: '500px', margin: '0 auto 1.5rem auto', fontSize: '0.92rem' }}>
                You currently have {selectedPlants.length} plant{selectedPlants.length === 1 ? '' : 's'} selected. Please select at least 2 plants from the catalog or use our interactive comparison tool.
              </p>
              <Link
                to="/compare"
                onClick={onClose}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: 'linear-gradient(135deg, var(--primary), var(--accent-teal))',
                  color: '#042f2e',
                  padding: '0.6rem 1.25rem',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 700,
                  textDecoration: 'none',
                  fontSize: '0.9rem'
                }}
              >
                Open Compare Page & Pick Plants →
              </Link>
            </div>
          ) : (
            <table 
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '0.9rem',
                minWidth: `${250 + selectedPlants.length * 280}px`
              }}
            >
              <thead>
                <tr style={{ borderBottom: '2px solid var(--table-border)' }}>
                  <th style={{ width: '220px', textAlign: 'left', padding: '1rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontSize: '0.78rem', fontFamily: 'var(--font-mono)' }}>
                    Trait / Attribute
                  </th>
                  {selectedPlants.map(plant => (
                    <th 
                      key={plant.id}
                      style={{
                        width: '280px',
                        textAlign: 'left',
                        padding: '1rem',
                        verticalAlign: 'top',
                        borderLeft: '1px solid var(--table-border)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                        <span className="family-tag" style={{ position: 'static' }}>{plant.classification?.family}</span>
                        <button
                          onClick={() => onRemovePlant(plant.id)}
                          title="Remove from comparison"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: 0
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                      <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: 600, color: 'var(--primary-light)', fontStyle: 'italic' }}>
                        {plant.name}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {plant.commonName}
                      </div>
                      {plant.sanskritName && plant.sanskritName !== ' - ' && (
                        <div style={{ fontSize: '0.82rem', color: 'var(--accent-teal)', fontWeight: 500, marginTop: '0.2rem' }}>
                          Sanskrit: {plant.sanskritName}
                        </div>
                      )}
                      <Link
                        to={`/plant/${plant.slug}`}
                        onClick={onClose}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          marginTop: '0.75rem',
                          fontSize: '0.8rem',
                          color: 'var(--primary)',
                          textDecoration: 'none',
                          fontWeight: 600
                        }}
                      >
                        View Profile <ArrowRight size={14} />
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Classification Row */}
                <tr style={{ background: 'var(--table-row-even)', borderBottom: '1px solid var(--table-border)' }}>
                  <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--primary-light)' }}>
                    Classification
                  </td>
                  {selectedPlants.map(plant => (
                    <td key={plant.id} style={{ padding: '0.85rem 1rem', borderLeft: '1px solid var(--table-border)' }}>
                      <div><strong>Genus:</strong> {plant.classification?.genus}</div>
                      <div><strong>Species:</strong> {plant.classification?.species}</div>
                    </td>
                  ))}
                </tr>

                {/* Phenology Row */}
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

                {/* Morphological Organ Rows */}
                {traitOrgans.map(organKey => (
                  <tr key={organKey} style={{ borderBottom: '1px solid var(--table-border)' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--text-main)' }}>
                      {organKey}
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
                                <strong style={{ color: 'var(--text-main)' }}>{k}:</strong> {stripFigCitation(v)}
                              </li>
                            ))}
                          </ul>
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {/* Etymology Row */}
                <tr style={{ background: 'var(--table-row-even)', borderBottom: '1px solid var(--table-border)' }}>
                  <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--accent)' }}>
                    Etymology
                  </td>
                  {selectedPlants.map(plant => (
                    <td key={plant.id} style={{ padding: '0.85rem 1rem', borderLeft: '1px solid var(--table-border)', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      {plant.etymology}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
