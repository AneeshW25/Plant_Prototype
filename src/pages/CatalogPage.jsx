import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Fuse from 'fuse.js';
import { Search, Layers, X, ArrowRight, RotateCcw } from 'lucide-react';
import { fetchAllPlants } from '../services/plantService';
import PlantCard from '../components/PlantCard';
import PlantCardSkeleton from '../components/PlantCardSkeleton';
import TraitComparer from '../components/TraitComparer';

export default function CatalogPage({ comparedPlantIds = [], onToggleCompare, onClearCompare }) {
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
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
    <main className="catalog-page-layout sidebar-aligned">
      <section className="hero" style={{ marginBottom: '2rem' }}>
        <h1>Botanical Taxonomy Library</h1>
        <p>
          Interactive botanical database featuring structured taxonomy, Sanskrit nomenclature, phenology timelines, and morphological organ traits.
        </p>

        {/* Search Bar with prominent focus ring and min 44px clear button */}
        <div className="search-wrapper">
          <Search className="search-icon" size={20} />
          <input
            type="text"
            className="search-input-box"
            placeholder="Search by scientific name, Sanskrit name, or common name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search botanical species"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="search-clear-btn"
              aria-label="Clear search input"
              title="Clear search"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </section>

      {/* Control Bar: Stats Counter & Active Filter Pills */}
      <div className="catalog-control-bar">
        <div className="control-stats-group">
          <span className="stats-text">
            Showing <strong className="highlight-count">{filteredPlants.length}</strong> of {plants.length} botanical species
          </span>
          {searchQuery && (
            <div className="active-filter-pill">
              <span>Query: "{searchQuery}"</span>
              <button
                type="button"
                className="pill-remove-btn"
                onClick={resetAllFilters}
                title="Remove query filter"
                aria-label="Remove search query filter"
              >
                <X size={13} />
              </button>
            </div>
          )}
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            className="btn-reset-filters"
            onClick={resetAllFilters}
          >
            <RotateCcw size={14} /> Clear Filter
          </button>
        )}
      </div>

      {/* Comparison Sticky Banner */}
      {comparedPlantIds.length > 0 && (
        <div className="compare-sticky-banner">
          <div className="banner-info">
            <Layers color="var(--accent-teal)" size={22} />
            <div>
              <span className="banner-title">
                {comparedPlantIds.length} plant{comparedPlantIds.length > 1 ? 's' : ''} selected for trait comparison
              </span>
              {comparedPlantIds.length < 2 && (
                <span className="banner-subtext">
                  (Select at least 1 more plant to compare side-by-side)
                </span>
              )}
            </div>
          </div>

          <div className="banner-actions">
            <Link to="/compare" className="btn-open-matrix">
              Open Comparison Matrix <ArrowRight size={16} />
            </Link>
            <button onClick={onClearCompare} className="btn-clear-compare">
              Clear All
            </button>
          </div>
        </div>
      )}

      {/* Catalog Render (Grid Cards or Skeletons) */}
      {loading ? (
        <section className="catalog-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <PlantCardSkeleton key={i} />
          ))}
        </section>
      ) : filteredPlants.length > 0 ? (
        <section className="catalog-grid">
          {filteredPlants.map((plant) => (
            <PlantCard 
              key={plant.id} 
              plant={plant}
              isCompared={comparedPlantIds.includes(plant.id)}
              onToggleCompare={onToggleCompare}
              searchQuery={searchQuery}
            />
          ))}
        </section>
      ) : (
        <div className="catalog-empty-state">
          <div className="empty-icon-wrap">
            <Search size={32} color="var(--accent-teal)" />
          </div>
          <h3>No botanical species found matching "{searchQuery}"</h3>
          <p>Try checking for typos or searching by family, genus, or Sanskrit name.</p>
          <button onClick={resetAllFilters} className="btn-reset-filters-lg">
            <RotateCcw size={16} /> Reset Search Query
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
