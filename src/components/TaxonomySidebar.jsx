import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  FolderTree, 
  Search, 
  X, 
  ChevronRight, 
  ChevronDown, 
  RotateCcw,
  ExternalLink
} from 'lucide-react';
import { cleanTaxonName } from '../utils/taxonomy';

export default function TaxonomySidebar({
  plants = [],
  selectedFamily = null,
  onSelectFamily,
  selectedGenus = null,
  onSelectGenus,
  selectedHabit = null,
  onSelectHabit,
  onResetAll,
  isMobileOpen = false,
  onCloseMobile
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFamilies, setExpandedFamilies] = useState(new Set());

  // Aggregate families and genera from plant data
  const taxonomyData = useMemo(() => {
    const familyMap = new Map();

    plants.forEach(plant => {
      const rawFamily = plant.classification?.family || 'Unclassified';
      const cleanFam = cleanTaxonName(rawFamily);
      const rawGenus = plant.classification?.genus || 'Unclassified';
      const cleanGen = cleanTaxonName(rawGenus);

      if (!familyMap.has(cleanFam)) {
        familyMap.set(cleanFam, {
          rawName: rawFamily,
          cleanName: cleanFam,
          count: 0,
          generaMap: new Map()
        });
      }

      const famObj = familyMap.get(cleanFam);
      famObj.count += 1;

      if (!famObj.generaMap.has(cleanGen)) {
        famObj.generaMap.set(cleanGen, {
          rawName: rawGenus,
          cleanName: cleanGen,
          count: 0
        });
      }

      famObj.generaMap.get(cleanGen).count += 1;
    });

    return Array.from(familyMap.values())
      .map(f => ({
        ...f,
        genera: Array.from(f.generaMap.values()).sort((a, b) => a.cleanName.localeCompare(b.cleanName))
      }))
      .sort((a, b) => a.cleanName.localeCompare(b.cleanName));
  }, [plants]);

  // Filtered families according to search term
  const filteredFamilies = useMemo(() => {
    if (!searchTerm.trim()) return taxonomyData;
    const q = searchTerm.toLowerCase().trim();

    return taxonomyData.filter(fam => {
      const famMatch = fam.cleanName.toLowerCase().includes(q) || fam.rawName.toLowerCase().includes(q);
      const genusMatch = fam.genera.some(g => g.cleanName.toLowerCase().includes(q) || g.rawName.toLowerCase().includes(q));
      return famMatch || genusMatch;
    });
  }, [taxonomyData, searchTerm]);

  // Keep selected family automatically expanded
  React.useEffect(() => {
    if (selectedFamily) {
      setExpandedFamilies(prev => {
        const next = new Set(prev);
        next.add(selectedFamily);
        return next;
      });
    }
  }, [selectedFamily]);

  const toggleExpand = (cleanName, e) => {
    e.stopPropagation();
    setExpandedFamilies(prev => {
      const next = new Set(prev);
      if (next.has(cleanName)) {
        next.delete(cleanName);
      } else {
        next.add(cleanName);
      }
      return next;
    });
  };

  const handleFamilyClick = (cleanName) => {
    if (onSelectFamily) {
      onSelectFamily(cleanName);
    }
    // Also toggle expansion
    setExpandedFamilies(prev => {
      const next = new Set(prev);
      if (!next.has(cleanName)) {
        next.add(cleanName);
      }
      return next;
    });
  };

  const handleGenusClick = (genusName, e) => {
    e.stopPropagation();
    if (onSelectGenus) {
      onSelectGenus(genusName);
    }
  };

  const habitOptions = [
    { label: 'All Habits', value: null },
    { label: '🌳 Trees', value: 'tree' },
    { label: '🌿 Shrubs', value: 'shrub' },
    { label: '🌱 Herbs', value: 'herb' },
    { label: '🪴 Climbers', value: 'climber' }
  ];

  const hasActiveFilters = Boolean(selectedFamily || selectedGenus || selectedHabit || searchTerm);

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div 
          className="sidebar-mobile-backdrop" 
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside className={`taxonomy-sidebar-card ${isMobileOpen ? 'mobile-open' : ''}`}>
        {/* Sidebar Header */}
        <div className="sidebar-header">
          <div className="sidebar-header-title">
            <div className="sidebar-icon-wrap">
              <FolderTree size={18} />
            </div>
            <div>
              <h3 className="sidebar-title">Taxonomy Explorer</h3>
              <span className="sidebar-subtitle">{taxonomyData.length} Botanical Families</span>
            </div>
          </div>

          {onCloseMobile && (
            <button 
              className="btn-sidebar-close-mobile" 
              onClick={onCloseMobile}
              aria-label="Close taxonomy filter drawer"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Sidebar Search */}
        <div className="sidebar-search-box">
          <Search size={14} className="sidebar-search-icon" />
          <input
            type="text"
            placeholder="Filter family or genus..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="sidebar-search-input"
            aria-label="Filter families and genera"
          />
          {searchTerm && (
            <button 
              className="sidebar-search-clear" 
              onClick={() => setSearchTerm('')}
              aria-label="Clear filter search"
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* Habit Quick Filter Section */}
        <div className="sidebar-section-habit">
          <span className="sidebar-section-title">Growth Habit</span>
          <div className="sidebar-habit-chips">
            {habitOptions.map(opt => {
              const isActive = selectedHabit === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  className={`habit-chip ${isActive ? 'active' : ''}`}
                  onClick={() => onSelectHabit && onSelectHabit(opt.value)}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Botanical Families Tree */}
        <div className="sidebar-families-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Families & Genera</span>
            {hasActiveFilters && onResetAll && (
              <button 
                type="button" 
                className="btn-sidebar-reset"
                onClick={onResetAll}
                title="Reset all filters"
              >
                <RotateCcw size={11} /> Reset
              </button>
            )}
          </div>

          {/* All Species Reset Item */}
          <button
            type="button"
            className={`family-nav-item all-item ${!selectedFamily && !selectedGenus ? 'selected' : ''}`}
            onClick={() => {
              if (onSelectFamily) onSelectFamily(null);
              if (onSelectGenus) onSelectGenus(null);
            }}
          >
            <div className="family-name-group">
              <span className="family-bullet">•</span>
              <span className="family-name-text">All Botanical Families</span>
            </div>
            <span className="family-count-badge">{plants.length}</span>
          </button>

          {/* Families List */}
          <div className="families-scroll-list">
            {filteredFamilies.length === 0 ? (
              <div className="sidebar-empty-search">
                <span>No family matches "{searchTerm}"</span>
              </div>
            ) : (
              filteredFamilies.map(fam => {
                const isSelected = selectedFamily === fam.cleanName;
                const isExpanded = expandedFamilies.has(fam.cleanName);

                return (
                  <div key={fam.cleanName} className="family-accordion-group">
                    <div 
                      className={`family-nav-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleFamilyClick(fam.cleanName)}
                    >
                      <button
                        type="button"
                        className="family-expand-toggle"
                        onClick={(e) => toggleExpand(fam.cleanName, e)}
                        aria-label={`Toggle genera for ${fam.cleanName}`}
                      >
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>

                      <div className="family-name-group">
                        <span className="family-name-text" title={fam.rawName}>
                          {fam.cleanName}
                        </span>
                      </div>

                      <div className="family-actions-group">
                        <span className="family-count-badge">{fam.count}</span>
                      </div>
                    </div>

                    {/* Genera Sub-list when expanded */}
                    {isExpanded && fam.genera.length > 0 && (
                      <div className="genera-sub-list">
                        {fam.genera.map(gen => {
                          const isGenSelected = selectedGenus === gen.cleanName;
                          return (
                            <button
                              key={gen.cleanName}
                              type="button"
                              className={`genus-nav-item ${isGenSelected ? 'selected' : ''}`}
                              onClick={(e) => handleGenusClick(gen.cleanName, e)}
                            >
                              <span className="genus-indicator">↳</span>
                              <span className="genus-name-text"><em>{gen.cleanName}</em></span>
                              <span className="genus-count-badge">{gen.count}</span>
                            </button>
                          );
                        })}

                        {/* Dedicated Family Detail Link */}
                        <Link 
                          to={`/family/${encodeURIComponent(fam.cleanName)}`} 
                          className="link-family-profile"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span>Full {fam.cleanName} Profile</span>
                          <ExternalLink size={11} />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
