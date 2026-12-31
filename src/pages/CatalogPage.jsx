import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Fuse from 'fuse.js';
import { 
  Search, 
  Layers, 
  X, 
  ArrowRight, 
  RotateCcw, 
  Filter, 
  ArrowUpDown,
  Leaf,
  History
} from 'lucide-react';
import { fetchAllPlants, extractAllPlantImages } from '../services/plantService';
import { cleanTaxonName } from '../utils/taxonomy';
import { useAuth } from '../context/AuthContext';
import PlantCard from '../components/PlantCard';
import PlantCardSkeleton from '../components/PlantCardSkeleton';
import TaxonomySidebar from '../components/TaxonomySidebar';
import TraitComparer from '../components/TraitComparer';
import FamilyBanner from '../components/FamilyBanner';
import GenusBanner from '../components/GenusBanner';

const MAX_RECENT_SEARCHES = 6;

function readRecentSearches(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((s) => String(s || '').trim())
      .filter((s) => s.length >= 2)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export default function CatalogPage({ comparedPlantIds = [], onToggleCompare, onClearCompare }) {
  const { user } = useAuth();
  const recentStorageKey = `floraindex_recent_searches_${user?.id || 'guest'}`;

  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Controls State
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState(() => readRecentSearches(recentStorageKey));
  const [selectedFamily, setSelectedFamily] = useState(null);
  const [selectedGenus, setSelectedGenus] = useState(null);
  const [selectedHabit, setSelectedHabit] = useState(null);
  const [sortBy, setSortBy] = useState('name-asc');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  const searchInputRef = useRef(null);

  const recordSearch = useCallback((rawTerm) => {
    const cleaned = String(rawTerm || '').trim();
    if (cleaned.length < 2) return;
    setRecentSearches((prev) => {
      const next = [
        cleaned,
        ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase())
      ].slice(0, MAX_RECENT_SEARCHES);
      try {
        localStorage.setItem(recentStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, [recentStorageKey]);

  const removeRecentSearch = useCallback((termToRemove) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item.toLowerCase() !== termToRemove.toLowerCase());
      try {
        localStorage.setItem(recentStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, [recentStorageKey]);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(recentStorageKey);
    } catch {
      // Ignore storage errors
    }
  }, [recentStorageKey]);

  // Debounced recording of deliberate text searches
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) return undefined;
    const timer = setTimeout(() => {
      recordSearch(trimmed);
    }, 850);
    return () => clearTimeout(timer);
  }, [searchQuery, recordSearch]);

  // Keyboard shortcut '/' to focus search input & handle quick search from header
  useEffect(() => {
    if (window.location.search.includes('focus=search')) {
      setTimeout(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }

    function handleKeyDown(e) {
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch catalog data
  useEffect(() => {
    async function loadCatalogData() {
      setLoading(true);
      const data = await fetchAllPlants();
      setPlants(data);
      setLoading(false);
    }
    loadCatalogData();
  }, []);

  // Fuse search configuration
  const fuse = useMemo(() => {
    return new Fuse(plants, {
      keys: [
        { name: 'name', weight: 0.35 },
        { name: 'sanskritName', weight: 0.25 },
        { name: 'commonName', weight: 0.2 },
        { name: 'classification.genus', weight: 0.1 },
        { name: 'classification.family', weight: 0.1 },
        { name: 'description', weight: 0.08 }
      ],
      threshold: 0.35,
      ignoreLocation: true
    });
  }, [plants]);

  // Unified Filter & Sort Pipeline
  const filteredAndSortedPlants = useMemo(() => {
    // 1. Text Search filtering
    let result = plants;
    if (searchQuery.trim() !== '') {
      result = fuse.search(searchQuery).map(res => res.item);
    }

    // 2. Family filter
    if (selectedFamily) {
      const targetFam = selectedFamily.toLowerCase();
      result = result.filter(p => {
        const pFam = p.classification?.family || '';
        return cleanTaxonName(pFam).toLowerCase() === targetFam || pFam.toLowerCase().includes(targetFam);
      });
    }

    // 3. Genus filter
    if (selectedGenus) {
      const targetGen = selectedGenus.toLowerCase();
      result = result.filter(p => {
        const pGen = p.classification?.genus || '';
        return cleanTaxonName(pGen).toLowerCase() === targetGen || pGen.toLowerCase().includes(targetGen);
      });
    }

    // 4. Habit filter
    if (selectedHabit) {
      const hTarget = selectedHabit.toLowerCase();
      result = result.filter(p => {
        const hText = (
          (p.traits?.['Plant Habit']?.['Habit'] || '') + ' ' +
          (p.traits?.['Stem & Bark']?.['Habit'] || '') + ' ' +
          (p.habit || '')
        ).toLowerCase();
        return hText.includes(hTarget);
      });
    }

    // 5. Sorting
    const sorted = [...result];
    switch (sortBy) {
      case 'name-desc':
        sorted.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
        break;
      case 'family-asc':
        sorted.sort((a, b) => {
          const famA = cleanTaxonName(a.classification?.family || '');
          const famB = cleanTaxonName(b.classification?.family || '');
          return famA.localeCompare(famB) || (a.name || '').localeCompare(b.name || '');
        });
        break;
      case 'photos-desc':
        sorted.sort((a, b) => {
          const countA = extractAllPlantImages(a).length;
          const countB = extractAllPlantImages(b).length;
          return countB - countA;
        });
        break;
      case 'name-asc':
      default:
        sorted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        break;
    }

    return sorted;
  }, [plants, searchQuery, fuse, selectedFamily, selectedGenus, selectedHabit, sortBy]);

  // Quick reset for all filters
  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedFamily(null);
    setSelectedGenus(null);
    setSelectedHabit(null);
  };

  const activeFiltersCount = (searchQuery ? 1 : 0) +
    (selectedFamily ? 1 : 0) +
    (selectedGenus ? 1 : 0) +
    (selectedHabit ? 1 : 0);

  // Selected plants for comparison banner & drawer
  const selectedPlants = useMemo(() => {
    return plants.filter(p => comparedPlantIds.includes(p.id));
  }, [plants, comparedPlantIds]);

  return (
    <main className="catalog-master-container">
      {/* Botanical Hero & Search Header */}
      <section className="catalog-hero-box">
        <div className="hero-content-wrap">
          <h1 className="hero-main-title">Botanical Taxonomy Library</h1>
          <p className="hero-subtitle">
            Explore curated morphological organ records, verified Sanskrit nomenclature,
            phenology calendars, and high-resolution herbarium specimens.
          </p>

          {/* Search Input Bar with Shortcut Indicator */}
          <div className="hero-search-wrapper">
            <Search className="hero-search-icon" size={20} />
            <input
              ref={searchInputRef}
              type="text"
              className="hero-search-input"
              placeholder="Search botanical species, Sanskrit name (संस्कृत), family, or genus..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onBlur={() => recordSearch(searchQuery)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  recordSearch(searchQuery);
                }
              }}
              aria-label="Search botanical species library"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="hero-search-clear"
                aria-label="Clear search input"
                title="Clear search"
              >
                <X size={16} />
              </button>
            ) : (
              <kbd className="hero-search-shortcut" title="Press / on your keyboard to search">/</kbd>
            )}
          </div>

          {/* Quick Suggestion Chips (based on previous searches, with fallback defaults) */}
          <div className="hero-quick-chips">
            <span className="chips-label">Quick Suggestions:</span>
            <button
              type="button"
              className={`chip-btn ${!searchQuery && !selectedFamily && !selectedGenus && !selectedHabit ? 'active' : ''}`}
              onClick={resetAllFilters}
            >
              All Species ({plants.length})
            </button>

            {recentSearches.length > 0 ? (
              <>
                {recentSearches.map((term) => {
                  const isActive =
                    searchQuery.trim().toLowerCase() === term.toLowerCase();
                  return (
                    <div
                      key={term}
                      className={`chip-pill-group ${isActive ? 'active' : ''}`}
                    >
                      <button
                        type="button"
                        className={`chip-btn chip-btn-recent ${isActive ? 'active' : ''}`}
                        onClick={() => {
                          if (isActive) {
                            setSearchQuery('');
                          } else {
                            setSearchQuery(term);
                            recordSearch(term);
                          }
                        }}
                        title={`Search "${term}"`}
                      >
                        <History size={12} className="chip-history-icon" />
                        <span>{term}</span>
                      </button>
                      <button
                        type="button"
                        className="chip-remove-btn"
                        onClick={() => removeRecentSearch(term)}
                        aria-label={`Remove "${term}" from recent searches`}
                        title="Remove from suggestions"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  className="chips-clear-btn"
                  onClick={clearRecentSearches}
                  title="Clear recent search suggestions"
                >
                  Clear
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={`chip-btn ${selectedHabit === 'tree' ? 'active' : ''}`}
                  onClick={() => setSelectedHabit(selectedHabit === 'tree' ? null : 'tree')}
                >
                  Trees
                </button>
                <button
                  type="button"
                  className={`chip-btn ${selectedHabit === 'shrub' ? 'active' : ''}`}
                  onClick={() => setSelectedHabit(selectedHabit === 'shrub' ? null : 'shrub')}
                >
                  Shrubs
                </button>
                <button
                  type="button"
                  className={`chip-btn ${selectedFamily === 'Fabaceae' ? 'active' : ''}`}
                  onClick={() => setSelectedFamily(selectedFamily === 'Fabaceae' ? null : 'Fabaceae')}
                >
                  Fabaceae
                </button>
                <button
                  type="button"
                  className={`chip-btn ${selectedFamily === 'Anacardiaceae' ? 'active' : ''}`}
                  onClick={() => setSelectedFamily(selectedFamily === 'Anacardiaceae' ? null : 'Anacardiaceae')}
                >
                  Anacardiaceae
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Main Two-Column Master Layout */}
      <div className="catalog-master-layout">
        {/* Left Column: Interactive Taxonomy Filter Sidebar */}
        <div className="catalog-sidebar-col">
          <TaxonomySidebar
            plants={plants}
            selectedFamily={selectedFamily}
            onSelectFamily={(fam) => {
              setSelectedFamily(fam);
              setSelectedGenus(null);
            }}
            selectedGenus={selectedGenus}
            onSelectGenus={setSelectedGenus}
            selectedHabit={selectedHabit}
            onSelectHabit={setSelectedHabit}
            onResetAll={resetAllFilters}
            isMobileOpen={isMobileFilterOpen}
            onCloseMobile={() => setIsMobileFilterOpen(false)}
          />
        </div>

        {/* Right Column: Species Grid & Dynamic Controls */}
        <div className="catalog-main-col">
          {/* Main Control Toolbar */}
          <div className="catalog-control-bar">
            {/* Left side: Results Count & Active Filter Pills */}
            <div className="control-left-group">
              {/* Mobile Filter Toggle Button */}
              <button
                type="button"
                className="btn-mobile-filter-toggle"
                onClick={() => setIsMobileFilterOpen(true)}
                aria-label="Open taxonomy filters"
              >
                <Filter size={16} />
                <span>Filters</span>
                {activeFiltersCount > 0 && (
                  <span className="mobile-filter-badge">{activeFiltersCount}</span>
                )}
              </button>

              <div className="control-counter-wrap">
                <span className="control-counter-text">
                  Showing <strong>{filteredAndSortedPlants.length}</strong> of {plants.length} botanical species
                </span>
              </div>
            </div>

            {/* Right side: Sort by & View Mode Toggle */}
            <div className="control-right-group">
              {/* Sort Selector */}
              <div className="sort-selector-wrap">
                <ArrowUpDown size={14} className="sort-icon" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="sort-dropdown"
                  aria-label="Sort botanical species"
                >
                  <option value="name-asc">Botanical Name (A → Z)</option>
                  <option value="name-desc">Botanical Name (Z → A)</option>
                  <option value="family-asc">Family Name (A → Z)</option>
                  <option value="photos-desc">Most Specimen Photos</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active Filter Badges Ribbon */}
          {activeFiltersCount > 0 && (
            <div className="active-filters-ribbon">
              <span className="active-ribbon-label">Active Filters:</span>

              {searchQuery && (
                <div className="filter-pill-tag">
                  <span>Query: "{searchQuery}"</span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Remove search filter"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              {selectedFamily && (
                <div className="filter-pill-tag">
                  <span>Family: {selectedFamily}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFamily(null);
                      setSelectedGenus(null);
                    }}
                    aria-label="Remove family filter"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              {selectedGenus && (
                <div className="filter-pill-tag">
                  <span>Genus: <em>{selectedGenus}</em></span>
                  <button
                    type="button"
                    onClick={() => setSelectedGenus(null)}
                    aria-label="Remove genus filter"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              {selectedHabit && (
                <div className="filter-pill-tag">
                  <span>Habit: {selectedHabit}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedHabit(null)}
                    aria-label="Remove habit filter"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              <button
                type="button"
                className="btn-clear-all-pill"
                onClick={resetAllFilters}
              >
                <RotateCcw size={11} /> Clear All
              </button>
            </div>
          )}

          {/* Genus Spotlight when a genus is clicked/selected */}
          {selectedGenus ? (
            <GenusBanner
              genusName={selectedGenus}
              plants={plants}
              onClearGenus={() => setSelectedGenus(null)}
              onSelectFamily={(fam) => {
                setSelectedFamily(fam);
                setSelectedGenus(null);
              }}
            />
          ) : selectedFamily ? (
            /* Family Spotlight when a family is clicked/selected */
            <FamilyBanner
              familyName={selectedFamily}
              plants={plants}
              onClearFamily={() => {
                setSelectedFamily(null);
                setSelectedGenus(null);
              }}
              selectedGenus={selectedGenus}
              onSelectGenus={setSelectedGenus}
            />
          ) : null}

          {/* Species Cards Grid */}
          {loading ? (
            <div className="catalog-species-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <PlantCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredAndSortedPlants.length > 0 ? (
            <div className="catalog-species-grid">
              {filteredAndSortedPlants.map((plant) => (
                <PlantCard
                  key={plant.id || plant.slug}
                  plant={plant}
                  searchQuery={searchQuery}
                />
              ))}
            </div>
          ) : (
            /* Empty State */
            <div className="catalog-empty-card">
              <div className="empty-icon-halo">
                {plants.length === 0 ? <Leaf size={32} /> : <Search size={32} />}
              </div>
              <h3 className="empty-title">
                {plants.length === 0 ? 'Botanical Catalog is Empty' : 'No botanical species found'}
              </h3>
              <p className="empty-description">
                {plants.length === 0
                  ? 'No plant records are currently present in the catalog. Ready for fresh entries from the contribution pipeline!'
                  : `No plant records matched your current combination of filters${searchQuery ? ` and search query "${searchQuery}"` : ''}.`}
              </p>
              {plants.length > 0 && (
                <div className="empty-actions">
                  <button
                    type="button"
                    className="btn-empty-reset"
                    onClick={resetAllFilters}
                  >
                    <RotateCcw size={15} /> Reset All Filters
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Floating Comparison Dock Bar */}
      {comparedPlantIds.length > 0 && (
        <div className="compare-floating-dock" role="region" aria-label="Selected plants comparison dock">
          <div className="dock-content-wrap">
            <div className="dock-left">
              <div className="dock-icon-box">
                <Layers size={20} />
              </div>
              <div className="dock-info">
                <div className="dock-title">
                  <strong>{comparedPlantIds.length}</strong> Species Selected for Trait Comparison
                </div>
                <div className="dock-subtitle">
                  {comparedPlantIds.length < 2 
                    ? 'Select at least 1 more plant to compare morphological traits'
                    : 'Compare organ morphology, phenology timelines & Sanskrit names side-by-side'
                  }
                </div>
              </div>
            </div>

            {/* Selected Thumbnails Carousel */}
            <div className="dock-thumbnails-row">
              {selectedPlants.map(plant => {
                const images = extractAllPlantImages(plant);
                const thumb = images.find(img => (img.organ || '').toLowerCase() === 'habit')?.url || images[0]?.url;
                return (
                  <div key={plant.id} className="dock-mini-thumb" title={plant.name}>
                    {thumb ? (
                      <img src={thumb} alt={plant.name} />
                    ) : (
                      <div className="dock-mini-placeholder"><Leaf size={14} color="var(--primary-light)" /></div>
                    )}
                    <button
                      type="button"
                      className="dock-thumb-remove"
                      onClick={() => onToggleCompare && onToggleCompare(plant)}
                      aria-label={`Remove ${plant.name} from comparison`}
                    >
                      <X size={10} />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="dock-right-actions">
              <Link to="/compare" className="btn-dock-open-matrix">
                <span>Open Matrix</span>
                <ArrowRight size={15} />
              </Link>
              <button 
                type="button" 
                onClick={onClearCompare} 
                className="btn-dock-clear"
                title="Deselect all"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Trait Comparison Modal */}
      <TraitComparer
        selectedPlants={selectedPlants}
        onRemovePlant={(id) => onToggleCompare({ id })}
        onClearAll={onClearCompare}
        onClose={() => setIsCompareModalOpen(false)}
        isOpen={isCompareModalOpen}
      />
    </main>
  );
}
