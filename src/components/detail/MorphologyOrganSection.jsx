import React, { useState, useRef, useEffect } from 'react';
import { Info, Search, X, Leaf, Maximize2, ChevronLeft, ChevronRight, ChevronDown, Tag } from 'lucide-react';
import { handleImageError, getImageAnnotations } from '../../services/plantService';
import GlossaryTooltip from './GlossaryTooltip';
import AnnotatedImage from '../AnnotatedImage';

const ORGAN_CATEGORIES = [
  { key: 'habit', title: 'Habit & Growth Form', color: 'var(--accent-teal)' },
  { key: 'stem', title: 'Stem & Bark', color: '#f59e0b' },
  { key: 'leaf', title: 'Foliage & Leaf', color: '#10b981' },
  { key: 'flower', title: 'Flower & Inflorescence', color: '#ec4899' },
  { key: 'fruit', title: 'Fruit & Seed', color: '#8b5cf6' }
];

const IDEAL_STACK_PHOTO_HEIGHT = 250;
const PHOTO_STACK_GAP = 14;

/**
 * Computes how many organ photos should stack vertically on the left
 * so they fill the column height only up to the right-side description height.
 */
function computeStackedPhotoCount(totalImages, traitsHeight, isDesktop) {
  if (totalImages <= 1 || !isDesktop) return Math.min(1, totalImages);
  if (!traitsHeight || traitsHeight < 420) return 1;
  const fitCount = Math.floor((traitsHeight + PHOTO_STACK_GAP) / (IDEAL_STACK_PHOTO_HEIGHT + PHOTO_STACK_GAP));
  return Math.min(totalImages, Math.max(1, fitCount));
}

function OrganContentBlock({
  cat,
  catTraits,
  catImages,
  plant,
  selectedIdx,
  onSelectPhoto,
  onPrevPhoto,
  onNextPhoto,
  handleOpenLightbox
}) {
  const traitsColRef = useRef(null);
  const [traitsHeight, setTraitsHeight] = useState(0);
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth > 960 : true
  );

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth > 960);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const el = traitsColRef.current;
    if (!el) return;

    const updateHeight = () => {
      setTraitsHeight(el.offsetHeight || 0);
    };
    updateHeight();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [catTraits]);

  const stackCount = computeStackedPhotoCount(catImages.length, traitsHeight, isDesktop);
  const shouldStretchLeft = isDesktop && traitsHeight >= 260;

  const stackedPhotos = Array.from({ length: stackCount }, (_, offset) => {
    const imgIdx = (selectedIdx + offset) % catImages.length;
    return { img: catImages[imgIdx], idx: imgIdx, isPrimary: offset === 0 };
  });

  return (
    <>

      {/* Side-by-Side Grid: Stacked Photos (Left, up to description height) | Characteristics Table (Right) */}
      <div className="organ-side-by-side-grid">
        {/* Left Column: Specimen Photos */}
        <div
          className="organ-photos-col"
          style={shouldStretchLeft ? { height: `${traitsHeight}px`, maxHeight: `${traitsHeight}px` } : undefined}
        >
          {stackedPhotos.length > 0 ? (
            <div className={`organ-active-photo-box ${shouldStretchLeft ? 'stretch-to-traits' : ''}`}>
              {stackedPhotos.map(({ img, idx, isPrimary }) => {
                const imgAnnotations = getImageAnnotations(plant?.annotations, img.url);
                const hasPins = Array.isArray(imgAnnotations) && imgAnnotations.length > 0;
                return (
                <div
                  key={`${idx}-${isPrimary ? 'primary' : 'stack'}`}
                  className={`organ-main-photo-card ${shouldStretchLeft ? 'fill-height' : ''} ${hasPins ? 'has-annotations' : ''}`}
                  onClick={() => handleOpenLightbox && handleOpenLightbox(img)}
                  title={`Click to view full screen ${cat.title} photo`}
                  tabIndex={0}
                  role="button"
                  aria-label={`Open fullscreen view of ${cat.title} photo ${idx + 1}`}
                >
                  <AnnotatedImage
                    src={img.url}
                    alt={`${plant.name} - ${cat.title} #${idx + 1}`}
                    annotations={imgAnnotations}
                    objectFit="contain"
                    style={{ width: '100%', height: '100%' }}
                    imgStyle={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                    onError={handleImageError}
                  />

                  {/* Image Overlays */}
                  <div className="image-organ-badge" style={{ borderColor: cat.color }}>
                    <span>{cat.title}</span>
                  </div>

                  {catImages.length > 1 && (
                    <div className="image-counter-badge">
                      {idx + 1} / {catImages.length}
                    </div>
                  )}

                  <div className="image-zoom-overlay">
                    <Maximize2 size={18} />
                    <span>View Fullscreen</span>
                  </div>

                  {/* Arrow Nav overlay on primary photo when multiple photos exist */}
                  {isPrimary && catImages.length > 1 && (
                    <>
                      <button
                        className="photo-nav-arrow prev"
                        onClick={(e) => onPrevPhoto(e, cat.key, catImages.length)}
                        title="Previous photo"
                        aria-label="Previous photo"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        className="photo-nav-arrow next"
                        onClick={(e) => onNextPhoto(e, cat.key, catImages.length)}
                        title="Next photo"
                        aria-label="Next photo"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </>
                  )}
                </div>
                );
              })}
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
        <div ref={traitsColRef} className="organ-traits-col">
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
                            subOrgan={organ}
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

      {/* Thumbnail Strip List underneath the photo & description section */}
      {catImages.length > 1 && (
        <div className="organ-thumb-strip-container organ-thumb-strip-below">
          <div className="thumb-strip-header">
            <span>Select photo to view:</span>
            <span className="thumb-strip-counter">({selectedIdx + 1} of {catImages.length})</span>
          </div>
          <div className="organ-thumb-strip">
            {catImages.map((img, idx) => (
              <button
                key={idx}
                className={`organ-thumb-btn ${idx === selectedIdx ? 'active' : ''}`}
                onClick={() => onSelectPhoto(cat.key, idx)}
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
    </>
  );
}

function OrganSectionCard({
  cat,
  catTraits,
  catImages,
  plant,
  selectedIdx,
  onSelectPhoto,
  onPrevPhoto,
  onNextPhoto,
  onClose,
  handleOpenLightbox
}) {
  return (
    <div key={cat.key} id={`organ-section-${cat.key}`} className="organ-side-by-side-card">
      <div className="organ-header-row">
        <div className="organ-header-title">
          <span
            className="organ-category-dot"
            style={{ backgroundColor: cat.color }}
          />
          <span className="organ-category-name">{cat.title}</span>
        </div>

        <div className="organ-header-badges">
          {typeof onClose === 'function' && (
            <button
              type="button"
              className="organ-close-btn"
              onClick={onClose}
              title={`Close ${cat.title}`}
              aria-label={`Close ${cat.title}`}
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <OrganContentBlock
        cat={cat}
        catTraits={catTraits}
        catImages={catImages}
        plant={plant}
        selectedIdx={selectedIdx}
        onSelectPhoto={onSelectPhoto}
        onPrevPhoto={onPrevPhoto}
        onNextPhoto={onNextPhoto}
        handleOpenLightbox={handleOpenLightbox}
      />
    </div>
  );
}

export default function MorphologyOrganSection({
  plant,
  allSpecimenImages = [],
  handleOpenLightbox
}) {
  const [traitSearchQuery, setTraitSearchQuery] = useState('');
  const [selectedOrganKey, setSelectedOrganKey] = useState(null);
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
      name.includes('peduncle') ||
      name.includes('disk') ||
      name.includes('disc')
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

  const allCategories = ORGAN_CATEGORIES;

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

      {/* Clickable Cards for Plant Parts + One Card for All Characters */}
      {(() => {
        const visibleCategories = allCategories.filter(cat => {
          const catTraits = validOrgans.filter(o => getOrganCategory(o.organ) === cat.key);
          const catImages = allSpecimenImages.filter(img => getOrganCategory(img.organ) === cat.key);
          return catTraits.length > 0 || catImages.length > 0;
        });

        const isAllSelected = selectedOrganKey === 'ALL';
        const firstPreviewUrl = allSpecimenImages[0]?.url || null;

        return (
          <>
            <div className="morph-organ-selector-grid" role="tablist" aria-label="Plant morphological parts">
              {visibleCategories.length > 0 && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={isAllSelected}
                  className={`morph-organ-selector-card ${isAllSelected ? 'is-selected' : ''}`}
                  style={{ '--organ-accent': 'var(--accent-teal)' }}
                  onClick={() =>
                    setSelectedOrganKey(prev => (prev === 'ALL' ? null : 'ALL'))
                  }
                >
                  <div className="morph-organ-card-thumb">
                    {firstPreviewUrl ? (
                      <img
                        src={firstPreviewUrl}
                        alt={`${plant.name} - All Characters`}
                        loading="lazy"
                        onError={handleImageError}
                      />
                    ) : (
                      <div className="morph-organ-card-thumb-empty">
                        <Info size={24} color="var(--accent-teal)" />
                      </div>
                    )}
                  </div>

                  <div className="morph-organ-card-body">
                    <div className="morph-organ-card-head">
                      <span
                        className="organ-category-dot"
                        style={{ backgroundColor: 'var(--accent-teal)' }}
                      />
                      <span className="morph-organ-card-title">All Characters</span>
                      <ChevronDown
                        size={16}
                        className={`morph-organ-card-chevron ${isAllSelected ? 'is-open' : ''}`}
                      />
                    </div>
                  </div>
                </button>
              )}

              {visibleCategories.map(cat => {
                const catImages = allSpecimenImages.filter(img => getOrganCategory(img.organ) === cat.key);
                const isSelected = selectedOrganKey === cat.key;
                const previewUrl = catImages[0]?.url || null;

                return (
                  <button
                    key={cat.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`morph-organ-selector-card ${isSelected ? 'is-selected' : ''}`}
                    style={{ '--organ-accent': cat.color }}
                    onClick={() =>
                      setSelectedOrganKey(prev => (prev === cat.key ? null : cat.key))
                    }
                  >
                    <div className="morph-organ-card-thumb">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={`${plant.name} - ${cat.title}`}
                          loading="lazy"
                          onError={handleImageError}
                        />
                      ) : (
                        <div className="morph-organ-card-thumb-empty">
                          <Leaf size={24} color={cat.color} />
                        </div>
                      )}
                    </div>

                    <div className="morph-organ-card-body">
                      <div className="morph-organ-card-head">
                        <span
                          className="organ-category-dot"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="morph-organ-card-title">{cat.title}</span>
                        <ChevronDown
                          size={16}
                          className={`morph-organ-card-chevron ${isSelected ? 'is-open' : ''}`}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Unified Single Card for All Characters (when 'ALL' card clicked) */}
            {selectedOrganKey === 'ALL' && visibleCategories.length > 0 && (
              <div className="organ-cards-container">
                <div className="organ-side-by-side-card">
                  <div className="organ-header-row">
                    <div className="organ-header-title">
                      <span
                        className="organ-category-dot"
                        style={{ backgroundColor: 'var(--accent-teal)' }}
                      />
                      <span className="organ-category-name">All Morphological Characteristics</span>
                    </div>

                    <div className="organ-header-badges">
                      <button
                        type="button"
                        className="organ-close-btn"
                        onClick={() => setSelectedOrganKey(null)}
                        title="Close All Morphological Characteristics"
                        aria-label="Close All Morphological Characteristics"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="organ-all-unified-body">
                    {visibleCategories.map((cat, cIdx) => {
                      const catTraits = validOrgans.filter(o => getOrganCategory(o.organ) === cat.key);
                      const catImages = allSpecimenImages.filter(img => getOrganCategory(img.organ) === cat.key);
                      const selectedIdx = Math.min(selectedPhotoMap[cat.key] || 0, Math.max(0, catImages.length - 1));

                      return (
                        <div
                          key={cat.key}
                          className={`organ-all-subsection ${cIdx > 0 ? 'has-divider' : ''}`}
                        >
                          <div className="organ-all-subhead">
                            <span
                              className="organ-category-dot"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span>{cat.title}</span>
                          </div>
                          <OrganContentBlock
                            cat={cat}
                            catTraits={catTraits}
                            catImages={catImages}
                            plant={plant}
                            selectedIdx={selectedIdx}
                            onSelectPhoto={handleSelectPhoto}
                            onPrevPhoto={handlePrevPhoto}
                            onNextPhoto={handleNextPhoto}
                            handleOpenLightbox={handleOpenLightbox}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Single Selected Part Detail View */}
            {selectedOrganKey && selectedOrganKey !== 'ALL' && (
              <div className="organ-cards-container">
                {visibleCategories
                  .filter(cat => cat.key === selectedOrganKey)
                  .map(cat => {
                    const catTraits = validOrgans.filter(o => getOrganCategory(o.organ) === cat.key);
                    const catImages = allSpecimenImages.filter(img => getOrganCategory(img.organ) === cat.key);
                    const selectedIdx = Math.min(selectedPhotoMap[cat.key] || 0, Math.max(0, catImages.length - 1));

                    return (
                      <OrganSectionCard
                        key={cat.key}
                        cat={cat}
                        catTraits={catTraits}
                        catImages={catImages}
                        plant={plant}
                        selectedIdx={selectedIdx}
                        onSelectPhoto={handleSelectPhoto}
                        onPrevPhoto={handlePrevPhoto}
                        onNextPhoto={handleNextPhoto}
                        onClose={() => setSelectedOrganKey(null)}
                        handleOpenLightbox={handleOpenLightbox}
                      />
                    );
                  })}
              </div>
            )}
          </>
        );
      })()}
    </div>
  );
}
