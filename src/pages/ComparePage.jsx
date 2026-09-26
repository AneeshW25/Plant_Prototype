import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Fuse from 'fuse.js';
import { Layers, ArrowLeft, Plus, X, ArrowRight, Search, Check, AlertCircle, Database, CheckSquare } from 'lucide-react';
import { fetchAllPlants } from '../services/plantService';

export default function ComparePage({ comparedPlantIds = [], onToggleCompare, onClearCompare }) {
  const [allPlants, setAllPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Local selection state synced with global state if provided, or allows user manipulation
  const [selectedIds, setSelectedIds] = useState(comparedPlantIds);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const data = await fetchAllPlants();
      setAllPlants(data);
      setLoading(false);
    }
    loadData();
  }, []);

  // Sync with prop when prop changes
  useEffect(() => {
    if (comparedPlantIds && comparedPlantIds.length > 0) {
      setSelectedIds(comparedPlantIds);
    }
  }, [comparedPlantIds]);

  const selectedPlants = useMemo(() => {
    return allPlants.filter(p => selectedIds.includes(p.id));
  }, [allPlants, selectedIds]);

  // Options for plants not currently selected
  const availablePlants = useMemo(() => {
    return allPlants.filter(p => !selectedIds.includes(p.id));
  }, [allPlants, selectedIds]);

  // Fuse search index
  const fuse = useMemo(() => {
    return new Fuse(allPlants, {
      keys: [
        { name: 'name', weight: 0.35 },
        { name: 'sanskritName', weight: 0.25 },
        { name: 'commonName', weight: 0.2 },
        { name: 'classification.genus', weight: 0.1 },
        { name: 'classification.species', weight: 0.1 }
      ],
      threshold: 0.35
    });
  }, [allPlants]);

  const searchedPlants = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return fuse.search(searchQuery).map(res => res.item);
  }, [fuse, searchQuery]);

  const handleSelectPlant = (plantId, replaceIndex = null) => {
    if (!plantId) return;
    if (replaceIndex !== null && replaceIndex >= 0 && replaceIndex < selectedIds.length) {
      const updated = [...selectedIds];
      updated[replaceIndex] = plantId;
      setSelectedIds(updated);
      const plantToToggle = allPlants.find(p => p.id === plantId);
      if (plantToToggle && onToggleCompare) {
        onToggleCompare(plantToToggle);
      }
    } else {
      if (!selectedIds.includes(plantId)) {
        const updated = [...selectedIds, plantId];
        setSelectedIds(updated);
        const plantToToggle = allPlants.find(p => p.id === plantId);
        if (plantToToggle && onToggleCompare) {
          onToggleCompare(plantToToggle);
        }
      }
    }
  };

  const handleRemovePlant = (plantId) => {
    const updated = selectedIds.filter(id => id !== plantId);
    setSelectedIds(updated);
    if (onToggleCompare) {
      onToggleCompare({ id: plantId });
    }
  };

  const handleClear = () => {
    setSelectedIds([]);
    if (onClearCompare) {
      onClearCompare();
    }
  };

  // Collect all unique organ trait keys across all selected plants
  const allTraitSections = useMemo(() => {
    const sections = new Set();
    selectedPlants.forEach(plant => {
      if (plant.traits) {
        Object.keys(plant.traits).forEach(key => sections.add(key));
      }
    });
    return Array.from(sections);
  }, [selectedPlants]);

  if (loading) {
    return (
      <main className="page-container">
        <Link to="/" className="back-nav">
          <ArrowLeft size={18} /> Back to Botanical Catalog
        </Link>
        <div style={{ padding: '4rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <h2>Loading Botanical Comparison Engine...</h2>
        </div>
      </main>
    );
  }

  return (
    <main className="page-container">
      {/* Top Header / Nav */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <Link to="/" className="back-nav" style={{ marginBottom: 0 }}>
          <ArrowLeft size={18} /> Return to Catalog
        </Link>

        {selectedPlants.length > 0 && (
          <button
            onClick={handleClear}
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#f87171',
              padding: '0.45rem 0.95rem',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <X size={16} /> Clear Selection
          </button>
        )}
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(20, 184, 166, 0.12)', border: '1px solid rgba(20, 184, 166, 0.3)', color: 'var(--accent-teal)', padding: '0.35rem 0.85rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.75rem' }}>
          <Layers size={14} /> Side-by-Side Morphological Analysis
        </div>
        <h1 style={{ fontSize: '2.2rem', fontFamily: 'var(--font-heading)', margin: '0 0 0.5rem 0', color: 'var(--text-main)' }}>
          Taxonomic Trait Comparison Matrix
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1rem', maxWidth: '750px', margin: 0 }}>
          Search and select at least 2 plant species by scientific name, Sanskrit name, or common name to compare their botanical characteristics side-by-side.
        </p>
      </div>

      {/* Plant Search & Selection Control Panel */}
      <div 
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-glass)',
          borderRadius: 'var(--radius-lg)',
          padding: '1.25rem 1.5rem',
          marginBottom: '2rem',
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Search size={18} color="var(--accent-teal)" />
          <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-main)' }}>
            Search Plant Name to Compare
          </span>
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: '650px' }}>
          <Search style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} size={18} />
          <input
            type="text"
            placeholder="Type plant name (e.g. Brugmansia, Vitex, Nirgundi, Paravatapadi)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem 2.75rem 0.75rem 2.6rem',
              background: 'var(--modal-bg)',
              border: '1px solid var(--border-glass)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--text-main)',
              fontSize: '0.95rem',
              outline: 'none',
              transition: 'border-color 0.2s ease'
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute',
                right: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer'
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Search Results Dropdown List */}
        {searchQuery.trim() !== '' && (
          <div 
            style={{
              marginTop: '0.75rem',
              background: 'var(--modal-bg)',
              border: '1px solid var(--accent-teal)',
              borderRadius: 'var(--radius-md)',
              maxHeight: '260px',
              overflowY: 'auto',
              boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
              padding: '0.5rem'
            }}
          >
            {searchedPlants.length > 0 ? (
              searchedPlants.map(plant => {
                const isSelected = selectedIds.includes(plant.id);
                return (
                  <div
                    key={plant.id}
                    style={{
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: isSelected ? 'rgba(20, 184, 166, 0.1)' : 'transparent',
                      borderBottom: '1px solid rgba(255,255,255,0.05)',
                      transition: 'background 0.15s ease'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--primary-light)', fontStyle: 'italic', fontSize: '0.95rem' }}>
                        {plant.name}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        Common: {plant.commonName} {plant.sanskritName && plant.sanskritName !== ' - ' ? `| Sanskrit: ${plant.sanskritName}` : ''}
                      </div>
                    </div>

                    <button
                      onClick={() => isSelected ? handleRemovePlant(plant.id) : handleSelectPlant(plant.id)}
                      style={{
                        background: isSelected ? 'rgba(239, 68, 68, 0.15)' : 'linear-gradient(135deg, var(--primary), var(--accent-teal))',
                        border: isSelected ? '1px solid rgba(239, 68, 68, 0.3)' : 'none',
                        color: isSelected ? '#f87171' : '#042f2e',
                        padding: '0.4rem 0.85rem',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem'
                      }}
                    >
                      {isSelected ? (
                        <>
                          <X size={14} /> Remove
                        </>
                      ) : (
                        <>
                          <Plus size={14} /> Add to Compare
                        </>
                      )}
                    </button>
                  </div>
                );
              })
            ) : (
              <div style={{ padding: '1rem', color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.9rem' }}>
                No plant species found matching "{searchQuery}".
              </div>
            )}
          </div>
        )}
      </div>

      {/* Validation Banner if less than 2 plants selected */}
      {selectedPlants.length < 2 && (
        <div 
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--accent-teal)',
            borderRadius: 'var(--radius-lg)',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: 'rgba(20, 184, 166, 0.15)', padding: '0.75rem', borderRadius: '50%', color: 'var(--accent-teal)' }}>
              <AlertCircle size={28} />
            </div>
            <div>
              <h3 style={{ margin: '0 0 0.4rem 0', color: 'var(--text-main)', fontSize: '1.25rem' }}>
                At Least 2 Plants Required for Comparison
              </h3>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                Currently you have {selectedPlants.length} plant{selectedPlants.length === 1 ? '' : 's'} selected. 
                Use the search box above or select at least 2 species below to build a side-by-side morphological matrix.
              </p>
            </div>
          </div>

          {/* Plant Pickers Card Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {/* Slot 1 */}
            <div style={{ background: 'var(--bg-dark)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-dim)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Plant Species #1
              </label>
              <select
                value={selectedIds[0] || ''}
                onChange={(e) => handleSelectPlant(e.target.value, 0)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  background: 'var(--modal-bg)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-main)',
                  fontSize: '0.95rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="" disabled>-- Select First Plant --</option>
                {allPlants.map(p => (
                  <option key={p.id} value={p.id} disabled={selectedIds[1] === p.id}>
                    {p.name} ({p.commonName})
                  </option>
                ))}
              </select>
              {selectedPlants[0] && (
                <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Selected: <strong style={{ color: 'var(--primary-light)', fontStyle: 'italic' }}>{selectedPlants[0].name}</strong>
                </div>
              )}
            </div>

            {/* Slot 2 */}
            <div style={{ background: 'var(--bg-dark)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-dim)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Plant Species #2
              </label>
              <select
                value={selectedIds[1] || ''}
                onChange={(e) => handleSelectPlant(e.target.value, 1)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  background: 'var(--modal-bg)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-main)',
                  fontSize: '0.95rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="" disabled>-- Select Second Plant --</option>
                {allPlants.map(p => (
                  <option key={p.id} value={p.id} disabled={selectedIds[0] === p.id}>
                    {p.name} ({p.commonName})
                  </option>
                ))}
              </select>
              {selectedPlants[1] && (
                <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Selected: <strong style={{ color: 'var(--primary-light)', fontStyle: 'italic' }}>{selectedPlants[1].name}</strong>
                </div>
              )}
            </div>
          </div>

          {/* Quick Select Preset Buttons */}
          <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--table-border)' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginRight: '0.75rem' }}>Quick Pair Presets:</span>
            <div style={{ display: 'inline-flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              {allPlants.length >= 2 && (
                <button
                  onClick={() => {
                    const pair = [allPlants[0].id, allPlants[1].id];
                    setSelectedIds(pair);
                    if (onToggleCompare) {
                      allPlants.forEach(p => {
                        if (pair.includes(p.id) && !comparedPlantIds.includes(p.id)) {
                          onToggleCompare(p);
                        }
                      });
                    }
                  }}
                  style={{
                    background: 'rgba(20, 184, 166, 0.1)',
                    border: '1px solid rgba(20, 184, 166, 0.3)',
                    color: 'var(--accent-teal)',
                    padding: '0.4rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  ⚡ Compare {allPlants[0].commonName || allPlants[0].name.split(' ')[0]} vs {allPlants[1].commonName || allPlants[1].name.split(' ')[0]}
                </button>
              )}
              {allPlants.length >= 4 && (
                <button
                  onClick={() => {
                    const pair = [allPlants[2].id, allPlants[3].id];
                    setSelectedIds(pair);
                    if (onToggleCompare) {
                      allPlants.forEach(p => {
                        if (pair.includes(p.id) && !comparedPlantIds.includes(p.id)) {
                          onToggleCompare(p);
                        }
                      });
                    }
                  }}
                  style={{
                    background: 'rgba(20, 184, 166, 0.1)',
                    border: '1px solid rgba(20, 184, 166, 0.3)',
                    color: 'var(--accent-teal)',
                    padding: '0.4rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  ⚡ Compare {allPlants[2].commonName || allPlants[2].name.split(' ')[0]} vs {allPlants[3].commonName || allPlants[3].name.split(' ')[0]}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Comparison Matrix Table (when at least 2 plants are selected) */}
      {selectedPlants.length >= 2 && (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-lg)', boxShadow: '0 20px 50px rgba(0,0,0,0.5)', overflow: 'hidden' }}>
          {/* Controls Bar */}
          <div style={{ padding: '1rem 1.5rem', background: 'var(--header-bg)', borderBottom: '1px solid var(--table-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                Comparing <strong style={{ color: 'var(--primary-light)' }}>{selectedPlants.length}</strong> species
              </span>
            </div>

            {/* Add More Plants Dropdown */}
            {availablePlants.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>+ Add another plant:</span>
                <select
                  value=""
                  onChange={(e) => handleSelectPlant(e.target.value)}
                  style={{
                    padding: '0.45rem 0.85rem',
                    background: 'var(--modal-bg)',
                    border: '1px solid var(--border-glass)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--text-main)',
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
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
                            onClick={() => handleRemovePlant(plant.id)}
                            title="Remove from matrix"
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
                          onChange={(e) => handleSelectPlant(e.target.value, idx)}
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
                        to={`/plant/${plant.slug}`}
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

                {/* Phenology Row */}
                <tr style={{ borderBottom: '1px solid var(--table-border)' }}>
                  <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--accent-teal)' }}>
                    Phenology (Flowering/Fruiting)
                  </td>
                  {selectedPlants.map(plant => (
                    <td key={plant.id} style={{ padding: '0.85rem 1rem', borderLeft: '1px solid var(--table-border)' }}>
                      <div>🌸 <strong>Flowering:</strong> {plant.floweringSeason || 'N/A'}</div>
                      <div>🍇 <strong>Fruiting:</strong> {plant.fruitingSeason || 'N/A'}</div>
                    </td>
                  ))}
                </tr>

                {/* Morphological Organ Rows */}
                {allTraitSections.map(organKey => (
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
                                <strong style={{ color: 'var(--text-main)' }}>{k}:</strong> {v}
                              </li>
                            ))}
                          </ul>
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {/* Synonyms Row */}
                <tr style={{ background: 'var(--table-row-even)', borderBottom: '1px solid var(--table-border)' }}>
                  <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--text-main)' }}>
                    Synonyms & Basionyms
                  </td>
                  {selectedPlants.map(plant => (
                    <td key={plant.id} style={{ padding: '0.85rem 1rem', borderLeft: '1px solid var(--table-border)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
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

                {/* Etymology Row */}
                <tr style={{ borderBottom: '1px solid var(--table-border)' }}>
                  <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: 'var(--accent)' }}>
                    Etymology & Naming
                  </td>
                  {selectedPlants.map(plant => (
                    <td key={plant.id} style={{ padding: '0.85rem 1rem', borderLeft: '1px solid var(--table-border)', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      {plant.etymology || 'N/A'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
