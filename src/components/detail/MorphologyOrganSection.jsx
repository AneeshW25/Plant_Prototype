import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Info, Search, X, Leaf, Maximize2, ChevronLeft, ChevronRight, ChevronDown, Tag, Camera } from 'lucide-react';
import { handleImageError, getImageAnnotations, getImageTitle } from '../../services/plantService';
import { buildSubOrganPhotoPlan, matchImagesForTraitRow, sortSubOrgansByCategory } from '../../utils/organPhotoMatcher';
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

function AlignedPhotoTraitsRow({
  cat,
  subOrgans,
  rowImages,
  badgeLabel,
  emptyTitle,
  emptyDesc,
  selectionKey,
  selectedIdx,
  onSelectPhoto,
  onPrevPhoto,
  onNextPhoto,
  plant,
  handleOpenLightbox,
  showSubOrganHeader = false,
  showInlineThumbStrip = false,
  showBottomThumbStrip = false,
  isCompactEmpty = false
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

  const subOrgansSignature = subOrgans
    .map((s) => `${s.organ}:${s.pairs?.length || 0}`)
    .join('|');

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
  }, [subOrgansSignature]);

  const safeIdx = rowImages.length > 0 ? Math.min(selectedIdx, rowImages.length - 1) : 0;
  const hasInlineThumbs = showInlineThumbStrip && rowImages.length > 1;
  const effectiveHeightForStack = hasInlineThumbs ? Math.max(0, traitsHeight - 62) : traitsHeight;
  const stackCount = computeStackedPhotoCount(rowImages.length, effectiveHeightForStack, isDesktop);
  const shouldStretchLeft = isDesktop && traitsHeight >= (hasInlineThumbs ? 320 : 260);

  const stackedPhotos = Array.from({ length: stackCount }, (_, offset) => {
    const imgIdx = (safeIdx + offset) % rowImages.length;
    return { img: rowImages[imgIdx], idx: imgIdx, isPrimary: offset === 0 };
  });

  const handleTraitRowClick = (e, matchedImgs) => {
    if (!matchedImgs || matchedImgs.length === 0 || rowImages.length <= 1) return;
    if (e.target.closest('.glossary-hover-word')) return;

    const matchedIndices = matchedImgs
      .map((m) => rowImages.findIndex((ri) => ri.url === m.url))
      .filter((idx) => idx !== -1);
    if (matchedIndices.length === 0) return;

    const currentPos = matchedIndices.indexOf(safeIdx);
    const nextIdx =
      currentPos !== -1
        ? matchedIndices[(currentPos + 1) % matchedIndices.length]
        : matchedIndices[0];
    onSelectPhoto(selectionKey, nextIdx);
  };

  return (
    <>
      <div className="organ-side-by-side-grid">
        {/* Left Column: Specimen Photos aligned to this characteristic block */}
        <div
          className="organ-photos-col"
          style={shouldStretchLeft ? { height: `${traitsHeight}px`, maxHeight: `${traitsHeight}px` } : undefined}
        >
          {stackedPhotos.length > 0 ? (
            <>
              <div className={`organ-active-photo-box ${shouldStretchLeft ? 'stretch-to-traits' : ''}`}>
                {stackedPhotos.map(({ img, idx, isPrimary }) => {
                  const imgAnnotations = getImageAnnotations(plant?.annotations, img.url);
                  const imgTitle = img.title || getImageTitle(plant, img.url);
                  const hasPins = Array.isArray(imgAnnotations) && imgAnnotations.length > 0;
                  return (
                    <div
                      key={`${idx}-${isPrimary ? 'primary' : 'stack'}`}
                      className={`organ-main-photo-card ${shouldStretchLeft ? 'fill-height' : ''} ${hasPins ? 'has-annotations' : ''}`}
                      onClick={() => handleOpenLightbox && handleOpenLightbox(img)}
                      title={imgTitle ? `${imgTitle} — Click to view full screen` : `Click to view full screen ${badgeLabel} photo`}
                      tabIndex={0}
                      role="button"
                      aria-label={`Open fullscreen view of ${imgTitle || `${badgeLabel} photo ${idx + 1}`}`}
                    >
                      <AnnotatedImage
                        src={img.url}
                        alt={imgTitle || `${plant.name} - ${badgeLabel} #${idx + 1}`}
                        annotations={imgAnnotations}
                        objectFit="contain"
                        style={{ width: '100%', height: '100%' }}
                        imgStyle={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                        onError={handleImageError}
                      />

                      {/* Image Overlays */}
                      <div className="image-organ-badge" style={{ borderColor: cat.color }}>
                        <span>{imgTitle || badgeLabel}</span>
                      </div>

                      {rowImages.length > 1 && (
                        <div className="image-counter-badge">
                          {idx + 1} / {rowImages.length}
                        </div>
                      )}

                      <div className="image-zoom-overlay">
                        <Maximize2 size={18} />
                        <span>View Fullscreen</span>
                      </div>

                      {/* Arrow Nav overlay on primary photo when multiple photos exist */}
                      {isPrimary && rowImages.length > 1 && (
                        <>
                          <button
                            className="photo-nav-arrow prev"
                            onClick={(e) => onPrevPhoto(e, selectionKey, rowImages.length)}
                            title="Previous photo"
                            aria-label="Previous photo"
                          >
                            <ChevronLeft size={18} />
                          </button>
                          <button
                            className="photo-nav-arrow next"
                            onClick={(e) => onNextPhoto(e, selectionKey, rowImages.length)}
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

              {hasInlineThumbs && (
                <div className="organ-row-thumb-strip" role="group" aria-label={`${badgeLabel} thumbnails`}>
                  {rowImages.map((img, idx) => {
                    const thumbTitle = img.title || getImageTitle(plant, img.url);
                    return (
                      <button
                        key={img.url || idx}
                        type="button"
                        className={`organ-row-thumb-btn ${idx === safeIdx ? 'active' : ''}`}
                        onClick={() => onSelectPhoto(selectionKey, idx)}
                        title={thumbTitle || `View ${badgeLabel} photo ${idx + 1}`}
                        aria-label={thumbTitle || `View ${badgeLabel} photo ${idx + 1}`}
                      >
                        <img
                          src={img.url}
                          alt={thumbTitle || `${plant.name} ${badgeLabel} #${idx + 1}`}
                          loading="lazy"
                          onError={handleImageError}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className={`organ-no-photos ${isCompactEmpty ? 'is-compact' : ''}`}>
              <div className="organ-no-photos-icon">
                <Leaf size={isCompactEmpty ? 24 : 32} color="var(--accent-teal)" />
              </div>
              <div className="organ-no-photos-text">
                <h5>{emptyTitle}</h5>
                <p>{emptyDesc}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Morphological Characteristics Table */}
        <div ref={traitsColRef} className="organ-traits-col">
          {subOrgans.length > 0 ? (
            subOrgans.map(({ organ, pairs }) => (
              <div key={organ} className="trait-table-wrapper">
                {showSubOrganHeader && (
                  <div className="sub-organ-title-row">
                    <h4 className="sub-organ-title">
                      <Tag size={13} color="var(--accent-teal)" />
                      <span>{organ}</span>
                    </h4>
                    {rowImages.length > 0 && (
                      <span className="sub-organ-photo-count">
                        <Camera size={11} />
                        <span>{rowImages.length} {rowImages.length === 1 ? 'photo' : 'photos'}</span>
                      </span>
                    )}
                  </div>
                )}
                <table className="traits-table">
                  <tbody>
                    {pairs.map(([char, val], i) => {
                      const matchedImgs = rowImages.length > 1
                        ? matchImagesForTraitRow(char, val, rowImages, plant)
                        : [];
                      const isRowClickable = matchedImgs.length > 0 && rowImages.length > 1;
                      const rowClasses = [
                        i % 2 === 0 ? 'even-row' : 'odd-row',
                        isRowClickable ? 'is-photo-clickable' : ''
                      ]
                        .filter(Boolean)
                        .join(' ');

                      return (
                        <tr
                          key={char}
                          className={rowClasses}
                          onClick={isRowClickable ? (e) => handleTraitRowClick(e, matchedImgs) : undefined}
                          title={isRowClickable ? 'Click to align left photo with this characteristic' : undefined}
                        >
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
                      );
                    })}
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

      {/* Thumbnail Strip List underneath when showing a single/unified photo group */}
      {showBottomThumbStrip && rowImages.length > 1 && (
        <div className="organ-thumb-strip-container organ-thumb-strip-below">
          <div className="thumb-strip-header">
            <span>Select photo to view:</span>
            <span className="thumb-strip-counter">({safeIdx + 1} of {rowImages.length})</span>
          </div>
          <div className="organ-thumb-strip">
            {rowImages.map((img, idx) => {
              const thumbTitle = img.title || getImageTitle(plant, img.url);
              return (
                <button
                  key={img.url || idx}
                  className={`organ-thumb-btn ${idx === safeIdx ? 'active' : ''}`}
                  onClick={() => onSelectPhoto(selectionKey, idx)}
                  title={thumbTitle || `Switch to photo #${idx + 1}`}
                  aria-label={thumbTitle || `View photo ${idx + 1}`}
                >
                  <img
                    src={img.url}
                    alt={thumbTitle || `${plant.name} thumbnail #${idx + 1}`}
                    loading="lazy"
                    onError={handleImageError}
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

function OrganContentBlock({
  cat,
  catTraits,
  catImages,
  allSpecimenImages,
  plant,
  selectedPhotoMap,
  onSelectPhoto,
  onPrevPhoto,
  onNextPhoto,
  handleOpenLightbox
}) {
  const plan = useMemo(
    () =>
      buildSubOrganPhotoPlan({
        catKey: cat.key,
        catTraits,
        catImages,
        allSpecimenImages,
        plant
      }),
    [cat.key, catTraits, catImages, allSpecimenImages, plant]
  );

  // Aligned per-sub-organ rows (e.g. Inflorescence, Flower, Calyx, Corolla, Disk, Androecium, Gynoecium)
  if (plan.useAlignedSubOrganRows && plan.subOrganRows.length > 0) {
    const isMultiSubOrgan = plan.subOrganRows.length > 1;

    return (
      <>
        <div className="organ-suborgan-rows">
          {plan.subOrganRows.map((row, rIdx) => {
            const selectionKey = isMultiSubOrgan ? `${cat.key}::${row.organ}` : cat.key;
            const selectedIdx = selectedPhotoMap[selectionKey] || 0;

            return (
              <div
                key={row.organ}
                className={`organ-suborgan-row ${rIdx > 0 ? 'has-divider' : ''}`}
              >
                <AlignedPhotoTraitsRow
                  cat={cat}
                  subOrgans={[{ organ: row.organ, pairs: row.pairs }]}
                  rowImages={row.images}
                  badgeLabel={isMultiSubOrgan ? row.organ : cat.title}
                  emptyTitle={isMultiSubOrgan ? `No ${row.organ} Photo` : `No ${cat.title} Photo`}
                  emptyDesc={
                    isMultiSubOrgan
                      ? `No specimen photo specifically matched to ${row.organ} yet.`
                      : 'Herbarium or field specimen photo not yet cataloged for this organ.'
                  }
                  selectionKey={selectionKey}
                  selectedIdx={selectedIdx}
                  onSelectPhoto={onSelectPhoto}
                  onPrevPhoto={onPrevPhoto}
                  onNextPhoto={onNextPhoto}
                  plant={plant}
                  handleOpenLightbox={handleOpenLightbox}
                  showSubOrganHeader={isMultiSubOrgan}
                  showInlineThumbStrip={isMultiSubOrgan}
                  showBottomThumbStrip={!isMultiSubOrgan}
                  isCompactEmpty={isMultiSubOrgan}
                />
              </div>
            );
          })}
        </div>

        {/* Keep any untagged/extra category photos accessible at the bottom */}
        {plan.unmatchedCatImages.length > 0 && (
          <div className="organ-thumb-strip-container organ-thumb-strip-below">
            <div className="thumb-strip-header">
              <span>Additional {cat.title} Specimen Photos:</span>
              <span className="thumb-strip-counter">({plan.unmatchedCatImages.length})</span>
            </div>
            <div className="organ-thumb-strip">
              {plan.unmatchedCatImages.map((img, idx) => {
                const thumbTitle = img.title || getImageTitle(plant, img.url);
                return (
                  <button
                    key={img.url || idx}
                    type="button"
                    className="organ-thumb-btn"
                    onClick={() => handleOpenLightbox && handleOpenLightbox(img)}
                    title={thumbTitle ? `${thumbTitle} — Click to view fullscreen` : `View ${cat.title} photo`}
                    aria-label={thumbTitle || `View additional ${cat.title} photo ${idx + 1}`}
                  >
                    <img
                      src={img.url}
                      alt={thumbTitle || `${plant.name} ${cat.title} #${idx + 1}`}
                      loading="lazy"
                      onError={handleImageError}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </>
    );
  }

  // Unified fallback (e.g. plant has no Fig citations, photo titles, or pins matching sub-organs yet)
  return (
    <AlignedPhotoTraitsRow
      cat={cat}
      subOrgans={catTraits}
      rowImages={catImages}
      badgeLabel={cat.title}
      emptyTitle={`No ${cat.title} Photo`}
      emptyDesc="Herbarium or field specimen photo not yet cataloged for this organ."
      selectionKey={cat.key}
      selectedIdx={selectedPhotoMap[cat.key] || 0}
      onSelectPhoto={onSelectPhoto}
      onPrevPhoto={onPrevPhoto}
      onNextPhoto={onNextPhoto}
      plant={plant}
      handleOpenLightbox={handleOpenLightbox}
      showSubOrganHeader={catTraits.length > 1}
      showInlineThumbStrip={false}
      showBottomThumbStrip={true}
      isCompactEmpty={false}
    />
  );
}

function OrganSectionCard({
  cat,
  catTraits,
  catImages,
  allSpecimenImages,
  plant,
  selectedPhotoMap,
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
        allSpecimenImages={allSpecimenImages}
        plant={plant}
        selectedPhotoMap={selectedPhotoMap}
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
                      const catTraits = sortSubOrgansByCategory(
                        cat.key,
                        validOrgans.filter(o => getOrganCategory(o.organ) === cat.key)
                      );
                      const catImages = allSpecimenImages.filter(img => getOrganCategory(img.organ) === cat.key);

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
                            allSpecimenImages={allSpecimenImages}
                            plant={plant}
                            selectedPhotoMap={selectedPhotoMap}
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
                    const catTraits = sortSubOrgansByCategory(
                      cat.key,
                      validOrgans.filter(o => getOrganCategory(o.organ) === cat.key)
                    );
                    const catImages = allSpecimenImages.filter(img => getOrganCategory(img.organ) === cat.key);

                    return (
                      <OrganSectionCard
                        key={cat.key}
                        cat={cat}
                        catTraits={catTraits}
                        catImages={catImages}
                        allSpecimenImages={allSpecimenImages}
                        plant={plant}
                        selectedPhotoMap={selectedPhotoMap}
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
