import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Leaf, Search, X, Sparkles, FolderTree } from 'lucide-react';
import { buildTaxonomyTree } from '../utils/taxonomy';
import { fetchAllPlants, extractAllPlantImages, handleImageError } from '../services/plantService';

export default function TaxonomySidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);

  // Selected state for horizontal pane expansion on click
  const [selectedFamilyName, setSelectedFamilyName] = useState(null);
  const [selectedGenusName, setSelectedGenusName] = useState(null);
  
  // Search state inside sidebar
  const [sidebarSearch, setSidebarSearch] = useState('');

  // Mobile viewport detector (<768px)
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' ? window.innerWidth < 768 : false);

  const isCatalogPage = location.pathname === '/';

  useEffect(() => {
    function handleResize() {
      setIsMobile(window.innerWidth < 768);
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    async function loadPlants() {
      setLoading(true);
      const data = await fetchAllPlants();
      setPlants(data);
      setLoading(false);
    }
    loadPlants();
  }, []);

  const taxonomyTree = useMemo(() => {
    return buildTaxonomyTree(plants);
  }, [plants]);

  // Filtered taxonomy tree based on search query
  const filteredTree = useMemo(() => {
    if (!sidebarSearch.trim()) return taxonomyTree;
    const q = sidebarSearch.toLowerCase().trim();

    return taxonomyTree.map(fam => {
      const famMatches = fam.familyName.toLowerCase().includes(q) || fam.fullFamily.toLowerCase().includes(q);
      const filteredGenera = fam.genera.map(gen => {
        const genMatches = gen.genusName.toLowerCase().includes(q) || gen.fullGenus.toLowerCase().includes(q);
        const filteredSpecies = gen.species.filter(sp => 
          sp.name.toLowerCase().includes(q) ||
          (sp.sanskritName && sp.sanskritName.toLowerCase().includes(q)) ||
          (sp.commonName && sp.commonName.toLowerCase().includes(q)) ||
          (sp.slug && sp.slug.toLowerCase().includes(q))
        );

        if (genMatches || filteredSpecies.length > 0) {
          return {
            ...gen,
            species: genMatches ? gen.species : filteredSpecies
          };
        }
        return null;
      }).filter(Boolean);

      if (famMatches || filteredGenera.length > 0) {
        return {
          ...fam,
          genera: famMatches ? fam.genera : filteredGenera
        };
      }
      return null;
    }).filter(Boolean);
  }, [taxonomyTree, sidebarSearch]);

  const handleFamilyClick = (famName) => {
    if (selectedFamilyName === famName) {
      setSelectedFamilyName(null);
      setSelectedGenusName(null);
    } else {
      setSelectedFamilyName(famName);
      setSelectedGenusName(null);
    }
  };

  const handleGenusClick = (genName) => {
    if (selectedGenusName === genName) {
      setSelectedGenusName(null);
    } else {
      setSelectedGenusName(genName);
    }
  };

  const selectedFamilyObj = useMemo(() => {
    if (!selectedFamilyName) return null;
    return filteredTree.find(f => f.familyName === selectedFamilyName) || null;
  }, [filteredTree, selectedFamilyName]);

  const selectedGenusObj = useMemo(() => {
    if (!selectedFamilyObj || !selectedGenusName) return null;
    return selectedFamilyObj.genera.find(g => g.genusName === selectedGenusName) || null;
  }, [selectedFamilyObj, selectedGenusName]);

  const handleSpeciesClick = (slug) => {
    navigate(`/plant/${encodeURIComponent(slug)}`);
  };

  if (!isCatalogPage) return null;

  // On Mobile (<768px): Render ONE pane at a time with a Back button and Breadcrumb
  if (isMobile) {
    return (
      <div className="mobile-taxonomy-wrapper">
        {/* Mobile Navigation Header & Breadcrumb */}
        <div className="mobile-pane-header">
          {selectedGenusObj ? (
            <div className="mobile-header-nav">
              <button
                className="btn-mobile-back"
                onClick={() => setSelectedGenusName(null)}
                aria-label="Back to genera"
              >
                <ChevronLeft size={18} /> Back to Genera
              </button>
              <div className="mobile-breadcrumb">
                <span>Families</span> / <span>{selectedFamilyName}</span> / <strong className="active-crumb">{selectedGenusName}</strong>
              </div>
            </div>
          ) : selectedFamilyObj ? (
            <div className="mobile-header-nav">
              <button
                className="btn-mobile-back"
                onClick={() => setSelectedFamilyName(null)}
                aria-label="Back to families"
              >
                <ChevronLeft size={18} /> Back to Families
              </button>
              <div className="mobile-breadcrumb">
                <span>Families</span> / <strong className="active-crumb">{selectedFamilyName}</strong>
              </div>
            </div>
          ) : (
            <div className="mobile-header-nav">
              <div className="mobile-breadcrumb">
                <FolderTree size={16} /> <strong className="active-crumb">Botanical Taxonomy Explorer</strong>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Active Single Pane Content */}
        <div className="mobile-pane-container">
          {selectedGenusObj ? (
            /* SPECIES PANE ON MOBILE */
            <div className="horiz-pane pane-species">
              <div className="pane-header">
                <div className="pane-title-group">
                  <span className="pane-subtitle">Species in Genus</span>
                  <h4 className="pane-title" style={{ color: 'var(--accent-teal)' }}>{selectedGenusObj.genusName}</h4>
                </div>
              </div>

              <div className="pane-content-area">
                <div className="horiz-list">
                  {selectedGenusObj.species.map(sp => {
                    const images = extractAllPlantImages(sp);
                    const habitImg = images.find(img => (img.organ || '').toLowerCase() === 'habit')?.url;
                    const thumb = habitImg || images[0]?.url || null;

                    return (
                      <div
                        key={sp.id || sp.slug}
                        className="horiz-item species-item"
                        onClick={() => handleSpeciesClick(sp.slug)}
                      >
                        {thumb ? (
                          <img src={thumb} alt={sp.name} className="horiz-sp-thumb" loading="lazy" onError={handleImageError} />
                        ) : (
                          <div className="horiz-sp-placeholder">
                            <Leaf size={14} color="var(--primary)" />
                          </div>
                        )}
                        <div className="sp-text">
                          <span className="sp-name">{sp.name}</span>
                          {sp.sanskritName && sp.sanskritName !== ' - ' && (
                            <span className="sp-sanskrit">Sanskrit: {sp.sanskritName}</span>
                          )}
                          {sp.commonName && (
                            <span className="sp-common">{sp.commonName}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : selectedFamilyObj ? (
            /* GENERA PANE ON MOBILE */
            <div className="horiz-pane pane-genera">
              <div className="pane-header">
                <div className="pane-title-group">
                  <span className="pane-subtitle">Genera in Family</span>
                  <h4 className="pane-title">{selectedFamilyObj.familyName}</h4>
                </div>
              </div>

              <div className="pane-content-area">
                <div className="horiz-list">
                  {selectedFamilyObj.genera.map(gen => {
                    const isGenSelected = selectedGenusName === gen.genusName;
                    return (
                      <div
                        key={gen.genusName}
                        className={`horiz-item gen-item ${isGenSelected ? 'selected' : ''}`}
                        onClick={() => handleGenusClick(gen.genusName)}
                      >
                        <div className="item-main-text">
                          <span className="gen-title">{gen.genusName}</span>
                        </div>
                        <ChevronRight size={16} className={`horiz-arrow ${isGenSelected ? 'active-arrow' : ''}`} />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* FAMILIES PANE ON MOBILE */
            <div className="horiz-pane pane-families">
              <div className="side-search-wrapper">
                <Search size={15} className="side-search-icon" />
                <input
                  type="text"
                  placeholder="Search family, genus..."
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                  aria-label="Search taxonomy families"
                />
                {sidebarSearch && (
                  <button className="side-search-clear" onClick={() => setSidebarSearch('')} aria-label="Clear search">
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="pane-content-area">
                {loading ? (
                  <div className="side-loading-box">
                    <Sparkles size={20} className="spin-icon" color="var(--primary)" />
                    <span>Loading families...</span>
                  </div>
                ) : filteredTree.length === 0 ? (
                  <div className="side-empty-box">
                    <p>No matching family found.</p>
                    <button className="btn-secondary-sm" onClick={() => setSidebarSearch('')}>Clear Search</button>
                  </div>
                ) : (
                  <div className="horiz-list">
                    <div className="horiz-col-title">
                      <span>Botanical Families</span>
                    </div>
                    {filteredTree.map(fam => {
                      const isSelected = selectedFamilyName === fam.familyName;
                      return (
                        <div
                          key={fam.familyName}
                          className={`horiz-item fam-item ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleFamilyClick(fam.familyName)}
                        >
                          <div className="item-main-text">
                            <span className="fam-title">{fam.familyName}</span>
                          </div>
                          <ChevronRight size={16} className={`horiz-arrow ${isSelected ? 'active-arrow' : ''}`} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // DESKTOP LAYOUT (≥768px): 3-Column horizontal expanding layout
  return (
    <div className="horizontal-taxonomy-container">
      {/* COLUMN 1: FAMILIES (Docked on left) */}
      <aside className="horiz-pane pane-families">
        <div className="side-search-wrapper">
          <Search size={15} className="side-search-icon" />
          <input
            type="text"
            placeholder="Search family, genus..."
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            aria-label="Search taxonomy families"
          />
          {sidebarSearch && (
            <button className="side-search-clear" onClick={() => setSidebarSearch('')} aria-label="Clear search">
              <X size={13} />
            </button>
          )}
        </div>

        <div className="pane-content-area">
          {loading ? (
            <div className="side-loading-box">
              <Sparkles size={20} className="spin-icon" color="var(--primary)" />
              <span>Loading families...</span>
            </div>
          ) : filteredTree.length === 0 ? (
            <div className="side-empty-box">
              <p>No matching family found.</p>
              <button className="btn-secondary-sm" onClick={() => setSidebarSearch('')}>Clear Search</button>
            </div>
          ) : (
            <div className="horiz-list">
              <div className="horiz-col-title">
                <span>Botanical Families</span>
              </div>
              {filteredTree.map(fam => {
                const isSelected = selectedFamilyName === fam.familyName;
                return (
                  <div
                    key={fam.familyName}
                    ref={(el) => {
                      if (isSelected && el) {
                        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                      }
                    }}
                    className={`horiz-item fam-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleFamilyClick(fam.familyName)}
                  >
                    <div className="item-main-text">
                      <span className="fam-title">{fam.familyName}</span>
                    </div>

                    <div className="item-actions">
                      <ChevronRight size={15} className={`horiz-arrow ${isSelected ? 'active-arrow' : ''}`} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* COLUMN 2: GENERA (Opens HORIZONTALLY to the right when a family is clicked) */}
      {selectedFamilyObj && (
        <aside className="horiz-pane pane-genera horiz-slide-in">
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-subtitle">Genera in</span>
              <h4 className="pane-title">{selectedFamilyObj.familyName}</h4>
            </div>
            <button className="pane-close-icon" onClick={() => setSelectedFamilyName(null)} title="Close Genera">
              <X size={14} />
            </button>
          </div>

          <div className="pane-content-area">
            <div className="horiz-list">
              {selectedFamilyObj.genera.map(gen => {
                const isGenSelected = selectedGenusName === gen.genusName;
                return (
                  <div
                    key={gen.genusName}
                    ref={(el) => {
                      if (isGenSelected && el) {
                        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                      }
                    }}
                    className={`horiz-item gen-item ${isGenSelected ? 'selected' : ''}`}
                    onClick={() => handleGenusClick(gen.genusName)}
                  >
                    <div className="item-main-text">
                      <span className="gen-title">{gen.genusName}</span>
                    </div>
                    <ChevronRight size={15} className={`horiz-arrow ${isGenSelected ? 'active-arrow' : ''}`} />
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      )}

      {/* COLUMN 3: SPECIES (Opens HORIZONTALLY to the right when a genus is clicked) */}
      {selectedGenusObj && selectedGenusObj.species.length > 0 && (
        <aside className="horiz-pane pane-species horiz-slide-in">
          <div className="pane-header">
            <div className="pane-title-group">
              <span className="pane-subtitle">Species in</span>
              <h4 className="pane-title" style={{ color: 'var(--accent-teal)' }}>{selectedGenusObj.genusName}</h4>
            </div>
            <button className="pane-close-icon" onClick={() => setSelectedGenusName(null)} title="Close Species">
              <X size={14} />
            </button>
          </div>

          <div className="pane-content-area">
            <div className="horiz-list">
              {selectedGenusObj.species.map(sp => {
                const images = extractAllPlantImages(sp);
                const habitImg = images.find(img => (img.organ || '').toLowerCase() === 'habit')?.url;
                const thumb = habitImg || images[0]?.url || null;

                return (
                  <div
                    key={sp.id || sp.slug}
                    className="horiz-item species-item"
                    onClick={() => handleSpeciesClick(sp.slug)}
                  >
                    {thumb ? (
                      <img src={thumb} alt={sp.name} className="horiz-sp-thumb" loading="lazy" onError={handleImageError} />
                    ) : (
                      <div className="horiz-sp-placeholder">
                        <Leaf size={14} color="var(--primary)" />
                      </div>
                    )}
                    <div className="sp-text">
                      <span className="sp-name">{sp.name}</span>
                      {sp.sanskritName && sp.sanskritName !== ' - ' && (
                        <span className="sp-sanskrit">Sanskrit: {sp.sanskritName}</span>
                      )}
                      {sp.commonName && (
                        <span className="sp-common">{sp.commonName}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
