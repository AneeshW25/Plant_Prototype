import React from 'react';
import { Search, X, Plus } from 'lucide-react';

export default function CompareSearchPanel({
  searchQuery,
  setSearchQuery,
  searchedPlants = [],
  selectedIds = [],
  onSelectPlant,
  onRemovePlant
}) {
  return (
    <div className="compare-search-card">
      <div className="search-card-header">
        <Search size={18} color="var(--accent-teal)" />
        <span>Search Plant Name to Compare</span>
      </div>

      <div className="compare-search-input-wrapper">
        <Search className="search-icon" size={18} />
        <input
          type="text"
          placeholder="Type plant name (e.g. Brugmansia, Vitex, Nirgundi, Paravatapadi)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="compare-search-input"
          aria-label="Search plant species to add to comparison matrix"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="search-clear-btn"
            aria-label="Clear search query"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Search Results Dropdown List */}
      {searchQuery.trim() !== '' && (
        <div className="compare-search-dropdown">
          {searchedPlants.length > 0 ? (
            searchedPlants.map(plant => {
              const isSelected = selectedIds.includes(plant.id);
              return (
                <div key={plant.id} className={`dropdown-item ${isSelected ? 'is-selected' : ''}`}>
                  <div className="item-text-group">
                    <div className="scientific-name">{plant.name}</div>
                    <div className="common-names">
                      Common: {plant.commonName || 'N/A'} {plant.sanskritName && plant.sanskritName !== ' - ' ? `| Sanskrit: ${plant.sanskritName}` : ''}
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`btn-dropdown-action ${isSelected ? 'remove' : 'add'}`}
                    onClick={() => isSelected ? onRemovePlant(plant.id) : onSelectPlant(plant.id)}
                    aria-label={isSelected ? `Remove ${plant.name}` : `Add ${plant.name}`}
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
            <div className="dropdown-empty-msg">
              No plant species found matching "{searchQuery}".
            </div>
          )}
        </div>
      )}
    </div>
  );
}
