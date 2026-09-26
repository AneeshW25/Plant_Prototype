import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Fuse from 'fuse.js';
import { Search, Layers, X, LayoutGrid, Table, ArrowRight } from 'lucide-react';
import { fetchAllPlants } from '../services/plantService';
import PlantCard from '../components/PlantCard';
import TraitComparer from '../components/TraitComparer';

export default function CatalogPage({ comparedPlantIds = [], onToggleCompare, onClearCompare }) {
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  useEffect(() => {
    async function loadCatalogData() {
      setLoading(true);
      const data = await fetchAllPlants();
      // Ensure sorted in alphabetical order by name
      const sortedData = [...data].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      setPlants(sortedData);
      setLoading(false);
    }
    loadCatalogData();
  }, []);

  // Fuse search instance
  const fuse = useMemo(() => {
    return new Fuse(plants, {
      keys: [
        { name: 'name', weight: 0.35 },
        { name: 'sanskritName', weight: 0.25 },
        { name: 'commonName', weight: 0.2 },
        { name: 'classification.genus', weight: 0.1 },
        { name: 'description', weight: 0.1 },
        { name: 'etymology', weight: 0.05 }
      ],
      threshold: 0.35
    });
  }, [plants]);

  // Filter pipeline: sort alphabetically
  const filteredPlants = useMemo(() => {
    if (searchQuery.trim() !== '') {
      return fuse.search(searchQuery).map(res => res.item);
    }
    return [...plants].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [plants, searchQuery, fuse]);

  const selectedPlants = useMemo(() => {
    return plants.filter(p => comparedPlantIds.includes(p.id));
  }, [plants, comparedPlantIds]);

  const activeFilterCount = searchQuery ? 1 : 0;

  const resetAllFilters = () => {
    setSearchQuery('');
  };

  return (
    <main>
      <section className="hero" style={{ marginBottom: '2.5rem' }}>
        <h1>Botanical Taxonomy Library</h1>
        <p>
          Interactive botanical database featuring structured taxonomy, Sanskrit nomenclature, phenology timelines, and morphological organ traits.
        </p>

        {/* Search Bar */}
        <div className="search-wrapper">
          <Search className="search-icon" size={20} />
          <input
            type="text"
            className="search-input-box"
            placeholder="Search by scientific name, Sanskrit name, or common name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute',
                right: '1.25rem',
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
      </section>

      {/* Control Bar: Stats Counter & View Mode Switcher */}
      <div 
        style={{
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.75rem',
          padding: '0.85rem 1.25rem',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-glass)',
          borderRadius: 'var(--radius-md)',
          backdropFilter: 'blur(8px)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Showing <strong style={{ color: 'var(--primary-light)' }}>{filteredPlants.length}</strong> of {plants.length} botanical species
          </span>
          {activeFilterCount > 0 && (
            <span style={{ fontSize: '0.8rem', background: 'rgba(20, 184, 166, 0.15)', border: '1px solid rgba(20, 184, 166, 0.3)', color: 'var(--accent-teal)', padding: '0.2rem 0.6rem', borderRadius: '12px' }}>
              {activeFilterCount} Filter{activeFilterCount > 1 ? 's' : ''} Active
            </span>
          )}
        </div>

        {/* View Mode Switcher: Grid vs Herbarium Register Table */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-dim)', fontWeight: 600 }}>LAYOUT:</span>
          <div style={{ display: 'flex', background: 'var(--modal-bg)', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-md)', padding: '3px' }}>
            <button
              onClick={() => setViewMode('grid')}
              title="Grid Card View"
              style={{
                background: viewMode === 'grid' ? 'var(--primary-dark)' : 'transparent',
                border: 'none',
                color: viewMode === 'grid' ? 'var(--text-main)' : 'var(--text-muted)',
                padding: '0.35rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.82rem',
                fontWeight: 600,
                transition: 'all 0.15s ease'
              }}
            >
              <LayoutGrid size={16} /> Grid Cards
            </button>

            <button
              onClick={() => setViewMode('table')}
              title="List View"
              style={{
                background: viewMode === 'table' ? 'var(--primary-dark)' : 'transparent',
                border: 'none',
                color: viewMode === 'table' ? 'var(--text-main)' : 'var(--text-muted)',
                padding: '0.35rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.82rem',
                fontWeight: 600,
                transition: 'all 0.15s ease'
              }}
            >
              <Table size={16} /> List
            </button>
          </div>
        </div>
      </div>

      {/* Comparison Sticky Banner */}
      {comparedPlantIds.length > 0 && (
        <div
          style={{
            position: 'sticky',
            top: '75px',
            zIndex: 80,
            background: 'var(--bg-card)',
            border: '1px solid var(--accent-teal)',
            backdropFilter: 'blur(12px)',
            borderRadius: 'var(--radius-md)',
            padding: '0.85rem 1.5rem',
            marginBottom: '2rem',
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
            animation: 'fadeIn 0.2s ease',
            flexWrap: 'wrap',
            gap: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Layers color="var(--accent-teal)" size={22} />
            <div>
              <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-main)', display: 'block' }}>
                {comparedPlantIds.length} plant{comparedPlantIds.length > 1 ? 's' : ''} selected for trait comparison
              </span>
              {comparedPlantIds.length < 2 && (
                <span style={{ fontSize: '0.8rem', color: 'var(--accent)' }}>
                  (Select at least 1 more plant to compare side-by-side)
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <Link
              to="/compare"
              style={{
                background: 'linear-gradient(135deg, var(--primary), var(--accent-teal))',
                color: '#042f2e',
                border: 'none',
                padding: '0.55rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              Open Comparison Matrix <ArrowRight size={16} />
            </Link>
            <button
              onClick={onClearCompare}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '0.85rem',
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Catalog Render (Grid Cards or Herbarium Register Table) */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '5rem 1rem', color: 'var(--text-muted)' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid rgba(20,184,166,0.2)', borderTopColor: 'var(--accent-teal)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 1rem auto' }} />
          <h3>Loading Botanical Catalog...</h3>
        </div>
      ) : filteredPlants.length > 0 ? (
        viewMode === 'grid' ? (
          <section className="catalog-grid">
            {filteredPlants.map((plant) => (
              <PlantCard 
                key={plant.id} 
                plant={plant}
                isCompared={comparedPlantIds.includes(plant.id)}
                onToggleCompare={onToggleCompare}
                viewMode="grid"
              />
            ))}
          </section>
        ) : (
          <div 
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-glass)',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              boxShadow: 'var(--card-shadow)'
            }}
          >
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: 'var(--header-bg)', borderBottom: '2px solid var(--table-border)', color: 'var(--text-dim)', textTransform: 'uppercase', fontSize: '0.76rem', fontFamily: 'var(--font-mono)' }}>
                    <th style={{ padding: '0.85rem 1rem', width: '50px', textAlign: 'center' }}>Compare</th>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Scientific Name & Taxonomy</th>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Common & Sanskrit Name</th>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Phenology</th>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'left' }}>Traits</th>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPlants.map((plant) => (
                    <PlantCard
                      key={plant.id}
                      plant={plant}
                      isCompared={comparedPlantIds.includes(plant.id)}
                      onToggleCompare={onToggleCompare}
                      viewMode="table"
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        <div style={{ textAlign: 'center', padding: '5rem 1rem', background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-lg)' }}>
          <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>No botanical species found matching your criteria.</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>Try clearing your active filters or changing your search terms.</p>
          <button
            onClick={resetAllFilters}
            style={{
              background: 'linear-gradient(135deg, var(--primary), var(--accent-teal))',
              color: '#042f2e',
              border: 'none',
              padding: '0.6rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer'
            }}
          >
            Reset All Filters
          </button>
        </div>
      )}

      {/* Trait Comparison Modal */}
      <TraitComparer
        selectedPlants={selectedPlants}
        onRemovePlant={(id) => onToggleCompare({ id })}
        onClearAll={onClearCompare}
        onClose={() => setIsCompareOpen(false)}
        isOpen={isCompareOpen}
      />
    </main>
  );
}
