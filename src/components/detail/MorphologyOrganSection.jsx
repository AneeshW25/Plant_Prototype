import React, { useState } from 'react';
import { Info, Search, X, Leaf, Maximize2, ChevronLeft, ChevronRight, Tag, Camera } from 'lucide-react';
import { handleImageError } from '../../services/plantService';
import GlossaryTooltip from './GlossaryTooltip';

const ORGAN_CATEGORIES = [
  { key: 'habit', title: 'Habit & Growth Form', icon: '🌳', color: 'var(--accent-teal)' },
  { key: 'stem', title: 'Stem & Bark', icon: '🪵', color: '#f59e0b' },
  { key: 'leaf', title: 'Foliage & Leaf', icon: '🍃', color: '#10b981' },
  { key: 'flower', title: 'Flower & Inflorescence', icon: '🌸', color: '#ec4899' },
  { key: 'fruit', title: 'Fruit & Seed', icon: '🍒', color: '#8b5cf6' }
];

export default function MorphologyOrganSection({
  plant,
  allSpecimenImages = [],
  handleOpenLightbox
}) {
  const [traitSearchQuery, setTraitSearchQuery] = useState('');
  const [activeOrganTab, setActiveOrganTab] = useState('ALL');
  const [selectedPhotoMap, setSelectedPhotoMap] = useState({});

  if (!plant) return null;

  // Process Trait Cards & Trait Filter
  const validOrgans = plant.traits ? Object.entries(plant.traits)
    .map(([organ, rawProps]) => {
      let validPairs = Object.entries(rawProps || {}).filter(
        ([, v]) => v !== null && v !== undefined && String(v).trim() !== ''
      );

      if (traitSearchQuery.trim() !== '') {
        const query = traitSearchQuery.toLowerCase();
        validPairs = validPairs.filter(([k, v]) =>
          k.toLowerCase().includes(query) || String(v).toLowerCase().includes(query) || organ.toLowerCase().includes(query)
        );
      }

      return { organ, pairs: validPairs };
    })
    .filter(item => item.pairs.length > 0) : [];

  const getOrganCategory = (organName) => {
    if (!organName) return 'other';
    const name = organName.toLowerCase();
    if (name.includes('habit') || name.includes('growth')) return 'habit';
    if (
      name.includes('stem') || 
      name.includes('bark') || 
      name.includes('trunk') || 
      name.includes('wood') || 
      name.includes('branch')
    ) return 'stem';
    if (
      name.includes('leaf') || 
      name.includes('foliage') || 
      name.includes('petiole') || 
      name.includes('stipule') || 
      name.includes('phyllotaxy') || 
      name.includes('lamina')
    ) return 'leaf';
    if (
      name.includes('flower') ||
      name.includes('inflorescence') ||
      name.includes('calyx') ||
      name.includes('corolla') ||
      name.includes('androecium') ||
      name.includes('gynoecium') ||
      name.includes('perianth') ||
      name.includes('sepal') ||
      name.includes('petal') ||
      name.includes('stamen') ||
      name.includes('anther') ||
      name.includes('filament') ||
      name.includes('pistil') ||
      name.includes('carpel') ||
      name.includes('ovary') ||
      name.includes('style') ||
      name.includes('stigma') ||
      name.includes('floral') ||
      name.includes('pedicel') ||
      name.includes('peduncle')
    ) return 'flower';
    if (
      name.includes('fruit') || 
      name.includes('seed') || 
      name.includes('pod') || 
      name.includes('capsule') || 
      name.includes('berry') || 
      name.includes('drupe')
    ) return 'fruit';
    return 'other';
  };

  // Check if any custom traits belong to 'other'
  const hasOtherTraits = validOrgans.some(o => getOrganCategory(o.organ) === 'other');
  const allCategories = hasOtherTraits
    ? [...ORGAN_CATEGORIES, { key: 'other', title: 'Other Botanical Traits', icon: '🔍', color: '#6366f1' }]
    : ORGAN_CATEGORIES;

  const handleSelectPhoto = (catKey, index) => {
    setSelectedPhotoMap(prev => ({
      ...prev,
      [catKey]: index
    }));
  };

  const handlePrevPhoto = (e, catKey, totalCount) => {
    e.stopPropagation();
    const curr = selectedPhotoMap[catKey] || 0;
    const next = (curr - 1 + totalCount) % totalCount;
    handleSelectPhoto(catKey, next);
  };

  const handleNextPhoto = (e, catKey, totalCount) => {
    e.stopPropagation();
    const curr = selectedPhotoMap[catKey] || 0;
    const next = (curr + 1) % totalCount;
    handleSelectPhoto(catKey, next);
  };

  return (
    <div className="detail-section" id="organ-characteristics" style={{ marginTop: '2.5rem' }}>
      {/* Top Header Bar with Live Trait Search */}
      <div className="organ-section-top-bar">
        <h3 className="section-title" style={{ margin: 0 }}>
          <Info size={20} color="var(--accent-teal)" /> Morphological Characteristics & Specimen Photos
        </h3>

        {/* Trait Live Search Input */}
        <div className="trait-search-wrapper">
          <Search size={16} className="trait-search-icon" />
          <input
            type="text"
            placeholder="Filter traits (e.g. calyx, corolla, opposite)..."
            value={traitSearchQuery}
            onChange={(e) => setTraitSearchQuery(e.target.value)}
            aria-label="Filter morphological traits"
          />
          {traitSearchQuery && (
            <button
              onClick={() => setTraitSearchQuery('')}
              className="trait-search-clear"
              aria-label="Clear trait filter"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Organ Navigation Filter Pills */}
      <div className="filter-pills" style={{ justifyContent: 'flex-start', margin: '1.25rem 0 1.75rem 0' }}>
        <button
          className={`pill ${activeOrganTab === 'ALL' ? 'active' : ''}`}
          onClick={() => setActiveOrganTab('ALL')}
        >
          All Organs
        </button>
        {allCategories.map(cat => {
          const hasTraits = validOrgans.some(o => getOrganCategory(o.organ) === cat.key);
          const organImgs = allSpecimenImages.filter(img => getOrganCategory(img.organ) === cat.key);
          if (!hasTraits && organImgs.length === 0) return null;

          return (
            <button
              key={cat.key}
              className={`pill ${activeOrganTab === cat.key ? 'active' : ''}`}
              onClick={() => setActiveOrganTab(cat.key)}
            >
              <span>{cat.icon}</span> {cat.title}
              {organImgs.length > 0 && (
                <span className="pill-count-sub">({organImgs.length} 📷)</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Organ-by-Organ Side-by-Side Section Cards */}
      <div className="organ-cards-container">
        {allCategories
          .filter(cat => activeOrganTab === 'ALL' || activeOrganTab === cat.key)
          .map(cat => {
            const catTraits = validOrgans.filter(o => getOrganCategory(o.organ) === cat.key);
            const catImages = allSpecimenImages.filter(img => getOrganCategory(img.organ) === cat.key);

            if (catTraits.length === 0 && catImages.length === 0) return null;

            const selectedIdx = Math.min(selectedPhotoMap[cat.key] || 0, Math.max(0, catImages.length - 1));
            const activePhoto = catImages[selectedIdx] || null;
            const totalTraitPairs = catTraits.reduce((acc, curr) => acc + curr.pairs.length, 0);

            return (
              <div key={cat.key} id={`organ-section-${cat.key}`} className="organ-side-by-side-card">
                {/* Organ Section Card Header */}
                <div className="organ-header-row">
                  <div className="organ-header-title">
                    <span className="organ-category-icon">{cat.icon}</span>
                    <span className="organ-category-name">{cat.title}</span>
                  </div>

                  <div className="organ-header-badges">
                    <span className="organ-trait-count-badge">
                      {totalTraitPairs} {totalTraitPairs === 1 ? 'Trait' : 'Traits'}
                    </span>
                    {catImages.length > 0 ? (
                      <span className="organ-photo-count-badge">
                        <Camera size={14} /> {catImages.length} {catImages.length === 1 ? 'Photo' : 'Photos'}
                      </span>
                    ) : (
                      <span className="organ-photo-count-badge empty">
                        No Photos
                      </span>
                    )}
                  </div>
                </div>

                {/* Side-by-Side Grid: Photos (Left) | Characteristics Table (Right) */}
                <div className="organ-side-by-side-grid">
                  {/* Left Column: Specimen Photos */}
                  <div className="organ-photos-col">
                    {activePhoto ? (
                      <div className="organ-active-photo-box">
                        {/* Primary Active Specimen Image */}
                        <div
                          className="organ-main-photo-card"
                          onClick={() => handleOpenLightbox && handleOpenLightbox(activePhoto)}
                          title={`Click to view full screen ${cat.title} photo`}
                          tabIndex={0}
                          role="button"
                          aria-label={`Open fullscreen view of ${cat.title} photo ${selectedIdx + 1}`}
                        >
                          <img
                            src={activePhoto.url}
                            alt={`${plant.name} - ${cat.title} #${selectedIdx + 1}`}
                            loading="lazy"
                            decoding="async"
                            onError={handleImageError}
                          />

                          {/* Image Overlays */}
                          <div className="image-organ-badge" style={{ borderColor: cat.color }}>
                            <span>{cat.title}</span>
                          </div>

                          {catImages.length > 1 && (
                            <div className="image-counter-badge">
                              {selectedIdx + 1} / {catImages.length}
                            </div>
                          )}

                          <div className="image-zoom-overlay">
                            <Maximize2 size={18} />
                            <span>View Fullscreen</span>
                          </div>

                          {/* Arrow Nav overlay when multiple photos exist */}
                          {catImages.length > 1 && (
                            <>
                              <button
                                className="photo-nav-arrow prev"
                                onClick={(e) => handlePrevPhoto(e, cat.key, catImages.length)}
                                title="Previous photo"
                                aria-label="Previous photo"
                              >
                                <ChevronLeft size={18} />
                              </button>
                              <button
                                className="photo-nav-arrow next"
                                onClick={(e) => handleNextPhoto(e, cat.key, catImages.length)}
                                title="Next photo"
                                aria-label="Next photo"
                              >
                                <ChevronRight size={18} />
                              </button>
                            </>
                          )}
                        </div>

                        {/* Interactive Thumbnail Filmstrip (when multiple photos exist) */}
                        {catImages.length > 1 && (
                          <div className="organ-thumb-strip-container">
                            <div className="thumb-strip-header">
                              <span>Select photo to view:</span>
                              <span className="thumb-strip-counter">({selectedIdx + 1} of {catImages.length})</span>
                            </div>
                            <div className="organ-thumb-strip">
                              {catImages.map((img, idx) => (
                                <button
                                  key={idx}
                                  className={`organ-thumb-btn ${idx === selectedIdx ? 'active' : ''}`}
                                  onClick={() => handleSelectPhoto(cat.key, idx)}
                                  title={`Switch to photo #${idx + 1}`}
                                  aria-label={`View photo ${idx + 1}`}
                                >
                                  <img
                                    src={img.url}
                                    alt={`${plant.name} thumbnail #${idx + 1}`}
                                    loading="lazy"
                                    onError={handleImageError}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Empty State when no photos exist for this organ */
                      <div className="organ-no-photos">
                        <div className="organ-no-photos-icon">
                          <Leaf size={32} color="var(--accent-teal)" />
                        </div>
                        <div className="organ-no-photos-text">
                          <h5>No {cat.title} Photo</h5>
                          <p>Herbarium or field specimen photo not yet cataloged for this organ.</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Morphological Characteristics Table */}
                  <div className="organ-traits-col">
                    {catTraits.length > 0 ? (
                      catTraits.map(({ organ, pairs }) => (
                        <div key={organ} className="trait-table-wrapper">
                          {catTraits.length > 1 && (
                            <h4 className="sub-organ-title">
                              <Tag size={13} color="var(--accent-teal)" />
                              <span>{organ}</span>
                            </h4>
                          )}
                          <table className="traits-table">
                            <tbody>
                              {pairs.map(([char, val], i) => (
                                <tr key={char} className={i % 2 === 0 ? 'even-row' : 'odd-row'}>
                                  <td className="trait-key-cell">{char}</td>
                                  <td className="trait-val-cell">
                                    <GlossaryTooltip
                                      text={val}
                                      organKey={cat.key}
                                      traitName={char}
                                      plant={plant}
                                      allSpecimenImages={allSpecimenImages}
                                      onOpenLightbox={handleOpenLightbox}
                                    />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ))
                    ) : (
                      <div className="empty-organ-traits">
                        No specific {cat.title} traits recorded in database matching search.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
