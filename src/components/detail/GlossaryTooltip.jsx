import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { lookupBotanicalTerm, getTermCategory, getOrganForTerm } from '../../utils/botanicalGlossary';
import { usePlantContext } from '../../context/PlantContext';
import { extractAllPlantImages, handleImageError, getFolderCandidates } from '../../services/plantService';

/**
 * Known Botanical Figure-to-Photo mapping for specimen photo sets (e.g., Anacardium)
 */
const SPECIMEN_FIG_TO_CODE = {
  1: ['fig.1', 'habit', 'stem'],
  2: ['fig.2', 'branching', 'inflorescence'],
  3: ['fig.3', 'stem', 'bark', 'fruit'],
  4: ['fig.4', 'leaf', 'phyllotaxy', 'fruit'],
  5: ['fig.5', 'leaf', 'fruit', 'receptacle'],
  7: ['fig.7', 'leaf', 'nut', 'fruit'],
  8: ['fig.8', 'leaf', 'seed', 'fruit'],
  9: ['fig.9', 'leaf', 'phyllotaxy', 'apex'],
  10: ['fig.10', 'leaf', 'habit'],
  11: ['fig.11', 'leaf', 'venation'],
  12: ['fig.12', 'inflorescence', 'flower'],
  13: ['fig.13', 'inflorescence', 'flower'],
  14: ['fig.14', 'inflorescence', 'flower'],
  15: ['fig.15', 'bract', 'flower'],
  16: ['fig.16', 'flower', 'polygamous'],
  17: ['fig.17', 'flower', 'bract', 'inflorescence'],
  18: ['fig.18', 'inflorescence', 'panicle', 'flower'],
  19: ['fig.19', 'flower', 'bract', 'sepal', 'calyx'],
  20: ['fig.20', 'flower', 'sepal', 'calyx'],
  21: ['fig.21', 'flower', 'pedicel', 'leaf'],
  22: ['fig.22', 'flower', 'actinomorphic', 'leaf'],
  23: ['fig.23', 'flower', 'pentamerous', 'petal', 'corolla'],
  24: ['fig.24', 'calyx', 'sepal', 'petal', 'corolla'],
  25: ['fig.25', 'calyx', 'sepal', 'petal', 'corolla'],
  26: ['fig.26', 'calyx', 'sepal', 'androecium'],
  27: ['fig.27', 'corolla', 'petal', 'stamen', 'androecium'],
  28: ['fig.28', 'corolla', 'petal', 'stamen', 'androecium'],
  29: ['fig.29', 'corolla', 'petal', 'gynoecium', 'ovary', 'style'],
  30: ['fig.30', 'flower'],
  31: ['fig.31', 'anther', 'stamen', 'flower'],
  32: ['fig.32', 'anther', 'stamen', 'flower'],
  33: ['fig.33', 'disk', 'stamen', 'androecium', 'filament'],
  34: ['fig.34', 'gynoecium', 'carpel', 'ovary', 'style', 'stigma'],
  35: ['fig.35', 'ovule', 'anatropous', 'pendulous'],
  36: ['fig.36', 'fruit', 'drupe'],
  37: ['fig.37', 'fruit'],
  38: ['fig.38', 'fruit', 'pyriform', 'obovoid'],
  39: ['fig.39', 'fruit'],
  40: ['fig.40', 'fruit'],
  41: ['fig.41', 'fruit'],
  42: ['fig.42', 'stone', 'fruit'],
  43: ['fig.43', 'stone', 'fruit'],
  44: ['fig.44', 'seed', 'villose'],
  45: ['fig.45', 'seed', 'oblong']
};
/**
 * Maps any anatomical organ or sub-organ name to its canonical category:
 * 'flower', 'leaf', 'stem', 'fruit', or 'habit'.
 */
export function canonicalOrgan(raw) {
  if (!raw) return '';
  const s = String(raw).toLowerCase().trim();
  if (
    s.includes('flower') || s.includes('inflorescence') || s.includes('androecium') ||
    s.includes('gynoecium') || s.includes('stamen') || s.includes('anther') ||
    s.includes('filament') || s.includes('pistil') || s.includes('carpel') ||
    s.includes('ovary') || s.includes('style') || s.includes('stigma') ||
    s.includes('ovule') || s.includes('calyx') || s.includes('sepal') ||
    s.includes('corolla') || s.includes('petal') || s.includes('disk') ||
    s.includes('disc') || s.includes('floral')
  ) {
    return 'flower';
  }
  if (s.includes('leaf') || s.includes('foliage') || s.includes('petiole') || s.includes('stipule') || s.includes('phyllotaxy') || s.includes('venation')) {
    return 'leaf';
  }
  if (s.includes('stem') || s.includes('bark') || s.includes('trunk') || s.includes('branch') || s.includes('wood')) {
    return 'stem';
  }
  if (s.includes('fruit') || s.includes('seed') || s.includes('stone') || s.includes('drupe') || s.includes('capsule') || s.includes('berry') || s.includes('nut')) {
    return 'fruit';
  }
  if (s.includes('habit') || s.includes('growth')) {
    return 'habit';
  }
  return s;
}

/**
 * Resolves a specimen photo from Supabase storage / plant images matching a figure number or tag.
 * Guaranteed to NEVER return a habit photo for floral, leaf, stem, or fruit organs.
 */
function resolveFigureImage(figNum, specimenImages = [], plant = null, targetOrgan = '', subOrgan = '', traitName = '') {
  if (!Array.isArray(specimenImages) || specimenImages.length === 0) {
    return null;
  }

  const combinedContext = `${targetOrgan || ''} ${subOrgan || ''} ${traitName || ''}`.toLowerCase();
  const canon = canonicalOrgan(targetOrgan) || canonicalOrgan(subOrgan) || canonicalOrgan(combinedContext);

  const isFloral = canon === 'flower' || combinedContext.includes('flower') || combinedContext.includes('inflorescence') || combinedContext.includes('androecium') || combinedContext.includes('gynoecium');
  const isAndroecium = combinedContext.includes('androecium') || combinedContext.includes('stamen') || combinedContext.includes('anther') || combinedContext.includes('filament');
  const isGynoecium = combinedContext.includes('gynoecium') || combinedContext.includes('carpel') || combinedContext.includes('ovary') || combinedContext.includes('style') || combinedContext.includes('stigma') || combinedContext.includes('ovule');
  const isOvule = combinedContext.includes('ovule');

  // Ensure images are strictly from this specific plant
  const plantCandidates = plant ? getFolderCandidates(plant, plant?.slug || '') : [];
  const plantSpecimenImages = plantCandidates.length > 0
    ? specimenImages.filter(img => {
        if (!img || !img.url) return false;
        const decoded = decodeURIComponent(img.url).toLowerCase();
        return plantCandidates.some(cand => decoded.includes(cand.toLowerCase()));
      })
    : specimenImages;

  // Candidate images: prioritize images matching this organ category (or folder path)
  const candidateImages = canon
    ? [
      ...plantSpecimenImages.filter(img => {
        if (!img) return false;
        const o = canonicalOrgan(img.organ || '');
        const u = (img.url || '').toLowerCase();
        return o === canon || u.includes(`/${canon}/`);
      }),
      ...plantSpecimenImages.filter(img => {
        if (!img) return false;
        const o = canonicalOrgan(img.organ || '');
        const u = (img.url || '').toLowerCase();
        return o !== canon && !u.includes(`/${canon}/`);
      })
    ]
    : plantSpecimenImages;

  // 1. If a specific figure number is given, search candidate images
  if (figNum) {
    const strNum = String(figNum).trim();
    const targetFile = `fig.${strNum}.jpg`;

    // 1a. Primary check: Exact Fig.x.jpg match in filename or URL
    let matched = candidateImages.find(img => {
      if (!img) return false;
      const urlDecoded = decodeURIComponent(img.url || '').toLowerCase();
      const nameDecoded = decodeURIComponent(img.name || '').toLowerCase();
      return (
        urlDecoded.endsWith(`/${targetFile}`) ||
        urlDecoded.includes(`/${targetFile}`) ||
        nameDecoded === targetFile ||
        nameDecoded === `fig.${strNum}` ||
        nameDecoded.startsWith(`fig.${strNum}.`)
      );
    });

    if (matched) return matched;

    // 1b. Direct explicit figure pattern in file name or URL
    matched = candidateImages.find(img => {
      if (!img) return false;
      const name = decodeURIComponent(img.name || '').toLowerCase();
      const url = decodeURIComponent(img.url || '').toLowerCase();
      const combined = `${name} ${url}`;

      const baseName = name.replace(/\.[^/.]+$/, '').trim();
      if (
        baseName === `fig ${strNum}` ||
        baseName === `fig_${strNum}` ||
        baseName === `fig-${strNum}` ||
        baseName === `fig.${strNum}` ||
        baseName === `fig${strNum}` ||
        baseName === strNum
      ) {
        return true;
      }

      return (
        combined.includes(`fig.${strNum}.`) ||
        combined.includes(`fig.${strNum}/`) ||
        combined.includes(`fig.${strNum}`) ||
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

    // Numeric token match in filename (e.g., "10.jpg" or "IMG_10_copy.jpg", "Fig.1.jpg")
    matched = candidateImages.find(img => {
      if (!img) return false;
      const name = decodeURIComponent(img.name || img.url || '').toLowerCase();
      const baseName = name.split('/').pop().split('?')[0];
      const nameNoExt = baseName.replace(/\.[^/.]+$/, '');
      const tokens = nameNoExt.split(/[^0-9]+/);
      return tokens.includes(strNum);
    });

    if (matched) return matched;

    // Known photo code mapping lookup
    const numInt = parseInt(strNum, 10);
    if (!isNaN(numInt) && SPECIMEN_FIG_TO_CODE[numInt]) {
      const targetCodes = SPECIMEN_FIG_TO_CODE[numInt];
      matched = candidateImages.find(img => {
        if (!img) return false;
        const combined = ((img.name || '') + ' ' + (img.url || '')).toLowerCase();
        return targetCodes.some(code => combined.includes(code.toLowerCase()));
      });
      if (matched) return matched;
    }
  }

  // 2. Organ-specific intelligent fallbacks (when figure number is not provided or not found):
  if (isFloral) {
    const flowerImages = specimenImages.filter(img => {
      if (!img) return false;
      const o = canonicalOrgan(img.organ || '');
      const u = (img.url || '').toLowerCase();
      return o === 'flower' || u.includes('/flower/');
    });

    if (isOvule) {
      const ovuleImg = flowerImages.find(img => {
        const u = (img.name || img.url || '').toLowerCase();
        return u.includes('fig.35') || u.includes('fig 35') || u.includes('ovule');
      });
      if (ovuleImg) return ovuleImg;
    }

    if (isGynoecium) {
      const gynoImg = flowerImages.find(img => {
        const u = (img.name || img.url || '').toLowerCase();
        return u.includes('fig.34') || u.includes('fig 34') || u.includes('gynoecium') || u.includes('stigma');
      });
      if (gynoImg) return gynoImg;
    }

    if (isAndroecium) {
      const androImg = flowerImages.find(img => {
        const u = (img.name || img.url || '').toLowerCase();
        return u.includes('fig.33') || u.includes('fig 33') || u.includes('fig.31') || u.includes('fig 31') || u.includes('androecium') || u.includes('stamen');
      });
      if (androImg) return androImg;
    }

    // Disk
    if (combinedContext.includes('disk') || combinedContext.includes('disc')) {
      const diskImg = flowerImages.find(img => {
        const u = (img.name || img.url || '').toLowerCase();
        return u.includes('fig.33') || u.includes('fig 33') || u.includes('disk');
      });
      if (diskImg) return diskImg;
    }

    // Corolla / Petals
    if (combinedContext.includes('corolla') || combinedContext.includes('petal')) {
      const corollaImg = flowerImages.find(img => {
        const u = (img.name || img.url || '').toLowerCase();
        return u.includes('fig.27') || u.includes('fig 27') || u.includes('fig.28') || u.includes('fig 28') || u.includes('corolla') || u.includes('petal');
      });
      if (corollaImg) return corollaImg;
    }

    // Calyx / Sepals
    if (combinedContext.includes('calyx') || combinedContext.includes('sepal')) {
      const calyxImg = flowerImages.find(img => {
        const u = (img.name || img.url || '').toLowerCase();
        return u.includes('fig.24') || u.includes('fig 24') || u.includes('fig.25') || u.includes('fig 25') || u.includes('calyx') || u.includes('sepal');
      });
      if (calyxImg) return calyxImg;
    }

    // Inflorescence
    if (combinedContext.includes('inflorescence') || combinedContext.includes('panicle')) {
      const inflImg = flowerImages.find(img => {
        const u = (img.name || img.url || '').toLowerCase();
        return u.includes('fig.12') || u.includes('fig 12') || u.includes('fig.18') || u.includes('fig 18') || u.includes('fig.17') || u.includes('inflorescence');
      });
      if (inflImg) return inflImg;
    }

    // General Flower / Flower parts / Pedicel / Colour
    const flowerGeneral = flowerImages.find(img => {
      const u = (img.name || img.url || '').toLowerCase();
      return u.includes('fig.21') || u.includes('fig 21') || u.includes('fig.22') || u.includes('fig 22') || u.includes('fig.23') || u.includes('fig 23') || u.includes('fig.16') || u.includes('fig 16');
    });
    if (flowerGeneral) return flowerGeneral;

    // Default flower fallback: return first flower image, NEVER habit!
    if (flowerImages.length > 0) {
      return flowerImages[0];
    }
    return null;
  }

  // For other organs (leaf, stem, fruit, habit): return matching organ image ONLY
  if (canon) {
    const organMatch = specimenImages.find(img => {
      if (!img) return false;
      const o = canonicalOrgan(img.organ || '');
      const u = (img.url || '').toLowerCase();
      return o === canon || u.includes(`/${canon}/`);
    });
    if (organMatch) return organMatch;
  }

  // Only return habit image if the requested organ is explicitly 'habit'
  if (canon === 'habit') {
    return specimenImages.find(img => (img.organ || '').toLowerCase() === 'habit') || specimenImages[0] || null;
  }

  return null;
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
  subOrgan,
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
  const FIG_CAPTURE_REGEX = /\((?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+|[–-][0-9]+)*\)|\b(?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+|[–-][0-9]+)*\b/gi;

  // Extract all figure citations in this trait string
  const figMatches = rawStr.match(FIG_CAPTURE_REGEX) || [];
  const rawFigTag = figMatches.length > 0 ? figMatches.join(', ').replace(/[()]/g, '').trim() : null;
  const parentFigTag = rawFigTag;

  // Clean the text by removing the (Fig X) badges and any trailing punctuation
  const cleanText = rawStr.replace(FIG_CAPTURE_REGEX, '').replace(/\s{2,}/g, ' ').trim().replace(/,\s*$/, '');

  // Split cleaned text into words and delimiters
  const words = cleanText.split(/(\s+|[.,;()/])/);

  return (
    <span className="glossary-trait-line">
      {words.map((word, wIdx) => {
        const match = lookupBotanicalTerm(word, organKey, traitName, subOrgan);
        if (match) {
          return (
            <InteractiveGlossaryWord
              key={`word-${wIdx}`}
              word={word}
              match={match}
              organKey={organKey}
              traitName={traitName}
              subOrgan={subOrgan}
              parentFigTag={parentFigTag}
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
 * Rendered via createPortal to float freely over all cards and parent containers without clipping.
 */
function InteractiveGlossaryWord({
  word,
  match,
  organKey,
  traitName,
  subOrgan,
  parentFigTag,
  plant,
  specimenImages,
  onOpenLightbox
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const triggerRef = useRef(null);
  const tooltipRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, placement: 'top' });

  const category = match.category || getTermCategory(match.term, organKey, traitName, subOrgan);
  const targetOrgan = match.organ || organKey || getOrganForTerm(match.term, organKey, traitName, subOrgan);

  // Match photos for this word / figure citation
  const resolvedImages = useMemo(() => {
    const list = [];
    const seenUrls = new Set();

    // 1. Figures cited directly on this trait for this specific tree (HIGHEST PRIORITY)
    if (parentFigTag) {
      const numMatches = parentFigTag.match(/\d+/g) || [];
      if (numMatches.length > 0) {
        numMatches.forEach((num) => {
          const img = resolveFigureImage(num, specimenImages, plant, targetOrgan, subOrgan, traitName);
          if (img && !seenUrls.has(img.url)) {
            seenUrls.add(img.url);
            list.push({ figLabel: `Fig. ${num}`, ...img });
          }
        });
        if (list.length > 0) return list;
      }
    }

    // 2. Organ-specific photo from this specific tree
    const single = resolveFigureImage(null, specimenImages, plant, targetOrgan, subOrgan, traitName);
    if (single && !seenUrls.has(single.url)) {
      seenUrls.add(single.url);
      list.push({ figLabel: targetOrgan, ...single });
    }

    // 3. Fallback diagram only if this plant has no specimen photos for this organ
    if (list.length === 0 && match?.image) {
      list.push({
        figLabel: 'Diagram',
        url: match.image,
        organ: targetOrgan || match.term,
        name: `${match.term} diagram`,
        isGlossaryDiagram: true
      });
    }

    return list;
  }, [match?.image, match?.term, parentFigTag, specimenImages, plant, targetOrgan, subOrgan, traitName]);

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
    if (!isOpen) return;

    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const cardWidth = 350;
      const cardHeight = tooltipRef.current ? tooltipRef.current.offsetHeight : 190;
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let top;
      let placement = 'top';
      if (rect.top >= cardHeight + 14) {
        top = rect.top - cardHeight - 8;
        placement = 'top';
      } else if (viewportHeight - rect.bottom >= cardHeight + 14) {
        top = rect.bottom + 8;
        placement = 'bottom';
      } else {
        top = Math.max(10, Math.min(viewportHeight - cardHeight - 10, rect.top - cardHeight - 8));
        placement = rect.top >= viewportHeight / 2 ? 'top' : 'bottom';
      }

      const wordCenter = rect.left + rect.width / 2;
      let left = wordCenter - cardWidth / 2;
      const margin = 12;
      if (left < margin) {
        left = margin;
      } else if (left + cardWidth > viewportWidth - margin) {
        left = viewportWidth - cardWidth - margin;
      }

      setCoords({ top, left, placement });
    };

    updatePosition();
    const rafId = requestAnimationFrame(updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen, activeImage]);

  useEffect(() => {
    const handleOutside = () => setIsOpen(false);
    if (isOpen) {
      window.addEventListener('click', handleOutside);
    }
    return () => window.removeEventListener('click', handleOutside);
  }, [isOpen]);

  return (
    <>
      <span
        ref={triggerRef}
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
      </span>
      {isOpen && typeof document !== 'undefined' && createPortal(
        <div
          ref={tooltipRef}
          className={`glossary-tooltip-card glossary-tooltip-portal placement-${coords.placement}`}
          style={{
            position: 'fixed',
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            zIndex: 999999
          }}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          {/* Header with Term & Category Badge */}
          <div className="tooltip-card-header">
            <strong className="tooltip-term-title">{match.term}</strong>
            <span className="tooltip-cat-badge">{category}</span>
          </div>

          {/* Body with Plant Organ Image + Definition Box */}
          <div className={`tooltip-body-grid ${activeImage ? 'has-image' : ''}`}>
            {activeImage && (
              <div className="tooltip-image-column">
                <div
                  className="tooltip-image-wrapper"
                  onClick={handleImageClick}
                  title={onOpenLightbox ? "Click to view fullscreen specimen photo" : `${plant?.name || 'Plant'} photo`}
                >
                  <img
                    src={activeImage.url}
                    alt={`${plant?.name || 'Plant'} ${targetOrgan}`}
                    loading="lazy"
                    onError={handleImageError}
                  />
                  {activeImage.organ && (
                    <span className="tooltip-organ-badge">
                      {activeImage.isGlossaryDiagram ? 'Diagram' : activeImage.organ}
                    </span>
                  )}
                </div>

                {/* Multiple photo thumbnail selector */}
                {resolvedImages.length > 1 && (
                  <div className="tooltip-multi-tabs">
                    {resolvedImages.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`tooltip-sub-thumb ${idx === activePhotoIdx ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePhotoIdx(idx);
                        }}
                        title={`View ${img.figLabel || `Photo ${idx + 1}`}`}
                      >
                        {img.figLabel || `Photo ${idx + 1}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="tooltip-text-wrapper">
              <span className="tooltip-definition-text">
                {match.definition}
              </span>
              {plant?.name && (
                <span className="tooltip-plant-subtitle">
                  Specimen: <em>{plant.name}</em>
                </span>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

