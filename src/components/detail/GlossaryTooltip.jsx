import React, { useState, useRef, useEffect, useMemo } from 'react';
import { lookupBotanicalTerm, getTermCategory, getOrganForTerm } from '../../utils/botanicalGlossary';
import { usePlantContext } from '../../context/PlantContext';
import { extractAllPlantImages, handleImageError } from '../../services/plantService';

/**
 * Known Botanical Figure-to-Photo mapping for specimen photo sets (e.g., Anacardium)
 */
const SPECIMEN_FIG_TO_CODE = {
  1: ['2139', '2148'],
  2: ['2148', '9133', '9137'],
  3: ['6260'],
  4: ['6264'],
  7: ['6276'],
  8: ['6281'],
  9: ['9131', '8734'],
  10: ['9140'],
  11: ['9142', '8734'],
  15: ['9145'],
  17: ['9149'],
  18: ['9151'],
  19: ['9152'],
  20: ['9154'],
  21: ['9159'],
  22: ['9163'],
  23: ['9167'],
  24: ['9170'],
  25: ['8259'],
  28: ['8285'],
  29: ['8290']
};

/**
 * Resolves a specimen photo from Supabase storage / plant images matching a figure number or tag.
 */
function resolveFigureImage(figNum, specimenImages = [], plant = null, targetOrgan = '') {
  if (!figNum || !Array.isArray(specimenImages) || specimenImages.length === 0) {
    return null;
  }

  const strNum = String(figNum).trim();
  const organLower = (targetOrgan || '').toLowerCase();

  // 1. Direct explicit figure pattern in file name or URL
  let matched = specimenImages.find(img => {
    if (!img) return false;
    const name = decodeURIComponent(img.name || '').toLowerCase();
    const url = decodeURIComponent(img.url || '').toLowerCase();
    const combined = `${name} ${url}`;

    // Exact filename match without extension (e.g. "fig 10.jpg" -> "fig 10")
    const baseName = name.replace(/\.[^/.]+$/, '').trim();
    if (
      baseName === `fig ${strNum}` ||
      baseName === `fig_${strNum}` ||
      baseName === `fig-${strNum}` ||
      baseName === `fig${strNum}` ||
      baseName === strNum
    ) {
      return true;
    }

    return (
      combined.includes(`fig ${strNum}`) ||
      combined.includes(`fig_${strNum}`) ||
      combined.includes(`fig-${strNum}`) ||
      combined.includes(`fig${strNum}`) ||
      combined.includes(`fig. ${strNum}`) ||
      combined.includes(`figure ${strNum}`) ||
      combined.includes(`figure_${strNum}`) ||
      combined.includes(`figure-${strNum}`) ||
      combined.includes(`figure${strNum}`)
    );
  });

  if (matched) return matched;

  // 2. Numeric token match in filename (e.g., "10.jpg" or "IMG_10_copy.jpg")
  matched = specimenImages.find(img => {
    if (!img) return false;
    const name = decodeURIComponent(img.name || img.url || '').toLowerCase();
    const baseName = name.split('/').pop().split('?')[0];
    const nameNoExt = baseName.replace(/\.[^/.]+$/, '');
    const tokens = nameNoExt.split(/[^0-9]+/);
    return tokens.includes(strNum);
  });

  if (matched) return matched;

  // 3. Known photo code mapping lookup
  const numInt = parseInt(strNum, 10);
  if (!isNaN(numInt) && SPECIMEN_FIG_TO_CODE[numInt]) {
    const targetCodes = SPECIMEN_FIG_TO_CODE[numInt];
    matched = specimenImages.find(img => {
      if (!img) return false;
      const combined = ((img.name || '') + ' ' + (img.url || '')).toLowerCase();
      return targetCodes.some(code => combined.includes(code.toLowerCase()));
    });
  }

  if (matched) return matched;

  // 4. Fallback: 1-indexed order if number is within bounds
  if (!isNaN(numInt) && numInt > 0 && numInt <= specimenImages.length) {
    matched = specimenImages[numInt - 1];
    if (matched) return matched;
  }

  // 5. Fallback: organ category match
  if (organLower) {
    matched = specimenImages.find(img => {
      if (!img || !img.organ) return false;
      const o = img.organ.toLowerCase();
      return o.includes(organLower) || organLower.includes(o);
    });
    if (matched) return matched;
  }

  return specimenImages[0] || null;
}

/**
 * GlossaryTooltip Component:
 * - Strips out visible blue/teal (Fig X) capsule badges.
 * - Embeds the figure specimen image from Supabase storage directly into the glossary hover tooltip
 *   of the word / description that is being illustrated by that figure.
 */
export default function GlossaryTooltip({
  text,
  organKey,
  traitName,
  plant: propPlant,
  allSpecimenImages: propImages,
  onOpenLightbox: propOnOpenLightbox
}) {
  const contextData = usePlantContext() || {};
  const currentPlant = propPlant || contextData.plant;
  const currentSpecimenImages = useMemo(() => {
    if (Array.isArray(propImages) && propImages.length > 0) return propImages;
    if (Array.isArray(contextData.allSpecimenImages) && contextData.allSpecimenImages.length > 0) {
      return contextData.allSpecimenImages;
    }
    if (currentPlant) return extractAllPlantImages(currentPlant);
    return [];
  }, [propImages, contextData.allSpecimenImages, currentPlant]);

  const onOpenLightbox = propOnOpenLightbox || contextData.onOpenLightbox;

  if (!text) return null;
  const rawStr = String(text);

  // Regex to detect figure citations like "(Fig 10)", "(Fig 21)", "(Fig 23, 24)", etc.
  const FIG_CAPTURE_REGEX = /\((?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+)*\)|\b(?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+)*\b/gi;

  // Extract all figure citations in this trait string
  const figMatches = rawStr.match(FIG_CAPTURE_REGEX) || [];
  const primaryFigTag = figMatches.length > 0 ? figMatches.join(', ').replace(/[()]/g, '').trim() : null;

  // Clean the text by removing the (Fig X) badges and any trailing punctuation
  const cleanText = rawStr.replace(FIG_CAPTURE_REGEX, '').trim().replace(/,\s*$/, '');

  // Split cleaned text into words and delimiters
  const words = cleanText.split(/(\s+|[.,;()/])/);

  // Check if any word in the cleaned text matches a botanical glossary term
  const hasGlossaryMatch = words.some(w => lookupBotanicalTerm(w));

  // If there is a figure citation but NO word matches a botanical glossary term
  // (e.g. "Yellow, with pink stripes (Fig 23, 24)" or "Trunk short, thick (Fig 1)"),
  // make the phrase itself an interactive element so the figure image is accessible!
  if (primaryFigTag && !hasGlossaryMatch && cleanText.trim() !== '') {
    return (
      <InteractiveGlossaryPhrase
        phrase={cleanText}
        organKey={organKey}
        traitName={traitName}
        parentFigTag={primaryFigTag}
        plant={currentPlant}
        specimenImages={currentSpecimenImages}
        onOpenLightbox={onOpenLightbox}
      />
    );
  }

  return (
    <span className="glossary-trait-line">
      {words.map((word, wIdx) => {
        const match = lookupBotanicalTerm(word);
        if (match) {
          return (
            <InteractiveGlossaryWord
              key={`word-${wIdx}`}
              word={word}
              match={match}
              organKey={organKey}
              parentFigTag={primaryFigTag}
              plant={currentPlant}
              specimenImages={currentSpecimenImages}
              onOpenLightbox={onOpenLightbox}
            />
          );
        }
        return word;
      })}
    </span>
  );
}

/**
 * Interactive Botanical Word Tooltip:
 * Displays botanical definition alongside the exact specimen photo from Supabase storage.
 */
function InteractiveGlossaryWord({
  word,
  match,
  organKey,
  parentFigTag,
  plant,
  specimenImages,
  onOpenLightbox
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const tooltipRef = useRef(null);
  const [positionClass, setPositionClass] = useState('tooltip-center');

  const category = getTermCategory(match.term);
  const targetOrgan = organKey || getOrganForTerm(match.term);

  // Match photos for this word / figure citation
  const resolvedImages = useMemo(() => {
    if (parentFigTag) {
      const numMatches = parentFigTag.match(/\d+/g) || [];
      if (numMatches.length > 0) {
        const list = [];
        numMatches.forEach(num => {
          const img = resolveFigureImage(num, specimenImages, plant, targetOrgan);
          if (img) list.push({ figLabel: `Fig ${num}`, ...img });
        });
        if (list.length > 0) return list;
      }
    }
    const single = resolveFigureImage(null, specimenImages, plant, targetOrgan);
    return single ? [{ figLabel: targetOrgan, ...single }] : [];
  }, [parentFigTag, specimenImages, plant, targetOrgan]);

  const activeImage = resolvedImages[activePhotoIdx] || resolvedImages[0] || null;
  const hideTimeoutRef = useRef(null);

  const handleMouseEnter = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
    hideTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 250);
  };

  useEffect(() => {
    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, []);

  const toggle = (e) => {
    e.stopPropagation();
    setIsOpen(!isOpen);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsOpen(!isOpen);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handleImageClick = (e) => {
    e.stopPropagation();
    if (activeImage && onOpenLightbox) {
      onOpenLightbox(activeImage);
    }
  };

  useEffect(() => {
    if (isOpen && tooltipRef.current) {
      const rect = tooltipRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      if (rect.right > viewportWidth - 20) {
        setPositionClass('tooltip-left');
      } else if (rect.left < 20) {
        setPositionClass('tooltip-right');
      } else {
        setPositionClass('tooltip-center');
      }
    }
  }, [isOpen]);

  useEffect(() => {
    const handleOutside = () => setIsOpen(false);
    if (isOpen) {
      window.addEventListener('click', handleOutside);
    }
    return () => window.removeEventListener('click', handleOutside);
  }, [isOpen]);

  return (
    <span
      className={`glossary-hover-word ${isOpen ? 'is-active-tap' : ''}`}
      tabIndex={0}
      role="button"
      aria-expanded={isOpen}
      aria-label={`Botanical definition for ${match.term}`}
      onClick={toggle}
      onKeyDown={handleKeyDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {word}
      {isOpen && (
        <span
          ref={tooltipRef}
          className={`glossary-tooltip-card ${positionClass}`}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          {/* Header with Term & Category Badge */}
          <span className="tooltip-card-header">
            <strong className="tooltip-term-title">{match.term}</strong>
            <span className="tooltip-cat-badge">{category}</span>
          </span>

          {/* Body with Plant Organ Image + Definition Box */}
          <span className={`tooltip-body-grid ${activeImage ? 'has-image' : ''}`}>
            {activeImage && (
              <span className="tooltip-image-column">
                <span
                  className="tooltip-image-wrapper"
                  onClick={handleImageClick}
                  title={onOpenLightbox ? "Click to view fullscreen specimen photo" : `${plant?.name || 'Plant'} photo`}
                >
                  <img
                    src={activeImage.url}
                    alt={`${plant?.name || 'Plant'} ${parentFigTag || targetOrgan}`}
                    loading="lazy"
                    onError={handleImageError}
                  />
                </span>

                {/* Multiple figure thumbnail selector (e.g. Fig 23 & 24) */}
                {resolvedImages.length > 1 && (
                  <span className="tooltip-multi-tabs">
                    {resolvedImages.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`tooltip-sub-thumb ${idx === activePhotoIdx ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePhotoIdx(idx);
                        }}
                        title={`View ${img.figLabel}`}
                      >
                        {img.figLabel}
                      </button>
                    ))}
                  </span>
                )}
              </span>
            )}

            <span className="tooltip-text-wrapper">
              <span className="tooltip-definition-text">
                {match.definition}
              </span>
            </span>
          </span>
        </span>
      )}
    </span>
  );
}

/**
 * Interactive Phrase Component:
 * Used when a trait has a figure citation but no single word matches a glossary term
 * (e.g. "Yellow, with pink stripes (Fig 23, 24)").
 */
function InteractiveGlossaryPhrase({
  phrase,
  organKey,
  traitName,
  parentFigTag,
  plant,
  specimenImages,
  onOpenLightbox
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const tooltipRef = useRef(null);
  const [positionClass, setPositionClass] = useState('tooltip-center');

  const targetOrgan = organKey || 'Morphology';

  const resolvedImages = useMemo(() => {
    if (parentFigTag) {
      const numMatches = parentFigTag.match(/\d+/g) || [];
      if (numMatches.length > 0) {
        const list = [];
        numMatches.forEach(num => {
          const img = resolveFigureImage(num, specimenImages, plant, targetOrgan);
          if (img) list.push({ figLabel: `Fig ${num}`, ...img });
        });
        if (list.length > 0) return list;
      }
    }
    const single = resolveFigureImage(null, specimenImages, plant, targetOrgan);
    return single ? [{ figLabel: targetOrgan, ...single }] : [];
  }, [parentFigTag, specimenImages, plant, targetOrgan]);

  const activeImage = resolvedImages[activePhotoIdx] || resolvedImages[0] || null;
  const hideTimeoutRef = useRef(null);

  const handleMouseEnter = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
    hideTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 250);
  };

  useEffect(() => {
    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, []);

  const toggle = (e) => {
    e.stopPropagation();
    setIsOpen(!isOpen);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsOpen(!isOpen);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handleImageClick = (e) => {
    e.stopPropagation();
    if (activeImage && onOpenLightbox) {
      onOpenLightbox(activeImage);
    }
  };

  useEffect(() => {
    if (isOpen && tooltipRef.current) {
      const rect = tooltipRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      if (rect.right > viewportWidth - 20) {
        setPositionClass('tooltip-left');
      } else if (rect.left < 20) {
        setPositionClass('tooltip-right');
      } else {
        setPositionClass('tooltip-center');
      }
    }
  }, [isOpen]);

  useEffect(() => {
    const handleOutside = () => setIsOpen(false);
    if (isOpen) {
      window.addEventListener('click', handleOutside);
    }
    return () => window.removeEventListener('click', handleOutside);
  }, [isOpen]);

  return (
    <span
      className={`glossary-hover-word ${isOpen ? 'is-active-tap' : ''}`}
      tabIndex={0}
      role="button"
      aria-expanded={isOpen}
      aria-label={`Morphological characteristic: ${phrase}`}
      onClick={toggle}
      onKeyDown={handleKeyDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {phrase}
      {isOpen && (
        <span
          ref={tooltipRef}
          className={`glossary-tooltip-card ${positionClass}`}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          {/* Header */}
          <span className="tooltip-card-header">
            <strong className="tooltip-term-title">{traitName || targetOrgan}</strong>
            <span className="tooltip-cat-badge">{targetOrgan}</span>
          </span>

          {/* Body */}
          <span className={`tooltip-body-grid ${activeImage ? 'has-image' : ''}`}>
            {activeImage && (
              <span className="tooltip-image-column">
                <span
                  className="tooltip-image-wrapper"
                  onClick={handleImageClick}
                  title={onOpenLightbox ? "Click to view fullscreen specimen photo" : `${plant?.name || 'Plant'} photo`}
                >
                  <img
                    src={activeImage.url}
                    alt={`${plant?.name || 'Plant'} ${parentFigTag || targetOrgan}`}
                    loading="lazy"
                    onError={handleImageError}
                  />
                </span>

                {/* Multiple figure thumbnail selector */}
                {resolvedImages.length > 1 && (
                  <span className="tooltip-multi-tabs">
                    {resolvedImages.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`tooltip-sub-thumb ${idx === activePhotoIdx ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePhotoIdx(idx);
                        }}
                        title={`View ${img.figLabel}`}
                      >
                        {img.figLabel}
                      </button>
                    ))}
                  </span>
                )}
              </span>
            )}

            <span className="tooltip-text-wrapper">
              <span className="tooltip-definition-text">
                {phrase}
              </span>
            </span>
          </span>
        </span>
      )}
    </span>
  );
}
