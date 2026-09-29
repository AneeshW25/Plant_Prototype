import React, { useState, useRef, useEffect } from 'react';
import { lookupBotanicalTerm, getTermCategory, getOrganForTerm } from '../../utils/botanicalGlossary';
import { usePlantContext } from '../../context/PlantContext';
import { extractAllPlantImages, handleImageError } from '../../services/plantService';
import { Maximize2, Camera } from 'lucide-react';

export default function GlossaryTooltip({ text, organKey, plant: propPlant, allSpecimenImages: propImages }) {
  if (!text) return null;
  const str = String(text);

  const words = str.split(/(\s+|[.,;()\/])/);

  return (
    <span>
      {words.map((word, i) => {
        const match = lookupBotanicalTerm(word);
        if (match) {
          return (
            <InteractiveGlossaryWord
              key={i}
              word={word}
              match={match}
              organKey={organKey}
              propPlant={propPlant}
              propImages={propImages}
            />
          );
        }
        return word;
      })}
    </span>
  );
}

function InteractiveGlossaryWord({ word, match, organKey, parentFigTag, propPlant, propImages }) {
  const [isOpen, setIsOpen] = useState(false);
  const tooltipRef = useRef(null);
  
  // Retrieve plant and specimen images from context if not explicitly passed as props
  const contextData = usePlantContext() || {};
  const currentPlant = propPlant || contextData.plant;
  const currentSpecimenImages = propImages || contextData.allSpecimenImages || [];
  const onOpenLightbox = contextData.onOpenLightbox;

  const category = getTermCategory(match.term);
  const targetOrgan = organKey || getOrganForTerm(match.term);

  // Position adjustment state to avoid screen boundary overflow
  const [positionClass, setPositionClass] = useState('tooltip-center');

  // Find matching specimen photo for this plant, organ, or figure citation
  const specimenImage = useMemoImageMatch(currentPlant, currentSpecimenImages, targetOrgan, parentFigTag);

  const toggleTooltip = (e) => {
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
    if (specimenImage && onOpenLightbox) {
      onOpenLightbox(specimenImage);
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
    const handleOutsideClick = () => setIsOpen(false);
    if (isOpen) {
      window.addEventListener('click', handleOutsideClick);
    }
    return () => window.removeEventListener('click', handleOutsideClick);
  }, [isOpen]);

  return (
    <span
      className={`glossary-hover-word ${isOpen ? 'is-active-tap' : ''}`}
      tabIndex={0}
      role="button"
      aria-expanded={isOpen}
      aria-label={`Botanical definition for ${match.term}`}
      onClick={toggleTooltip}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      {word}
      {isOpen && (
        <span ref={tooltipRef} className={`glossary-tooltip-card ${positionClass}`}>
          {/* Header with Term & Category Badge */}
          <span className="tooltip-card-header">
            <strong className="tooltip-term-title">{match.term}</strong>
            <span className="tooltip-cat-badge">{category}</span>
          </span>

          {/* Body with Plant Organ Image + Definition Box */}
          <span className={`tooltip-body-grid ${specimenImage ? 'has-image' : ''}`}>
            {specimenImage && (
              <span
                className="tooltip-image-wrapper"
                onClick={handleImageClick}
                title={onOpenLightbox ? "Click to view fullscreen photo" : `${currentPlant?.name || 'Plant'} ${parentFigTag || specimenImage.organ || targetOrgan} photo`}
              >
                <img
                  src={specimenImage.url}
                  alt={`${currentPlant?.name || 'Plant'} ${parentFigTag || specimenImage.organ || targetOrgan}`}
                  loading="lazy"
                  onError={handleImageError}
                />
                <span className="tooltip-organ-badge">
                  <span>{parentFigTag || specimenImage.organ || targetOrgan}</span>
                  {onOpenLightbox && <Maximize2 size={9} />}
                </span>
              </span>
            )}

            <span className="tooltip-text-wrapper">
              <span className="tooltip-definition-text">
                {match.definition}
              </span>
              {parentFigTag && (
                <span className="tooltip-fig-ref">
                  <Camera size={12} />
                  <span>Figure Specimen: <strong>{parentFigTag}</strong></span>
                </span>
              )}
              {currentPlant && specimenImage && (
                <span className="tooltip-plant-subtitle">
                  {currentPlant.name} • {parentFigTag ? `${parentFigTag} photo` : `${specimenImage.organ || targetOrgan} photo`}
                </span>
              )}
            </span>
          </span>
        </span>
      )}
    </span>
  );
}

/**
 * Helper hook to resolve the best matching plant photo for an organ or figure tag
 */
function useMemoImageMatch(plant, specimenImages, targetOrgan, parentFigTag) {
  return React.useMemo(() => {
    // 1. Try to match by parentFigTag if present (e.g. "Fig 21")
    if (parentFigTag && Array.isArray(specimenImages) && specimenImages.length > 0) {
      const numMatches = parentFigTag.match(/\d+/g) || [];
      if (numMatches.length > 0) {
        const figNum = parseInt(numMatches[0], 10);
        const strNum = String(figNum);

        // a. Direct explicit fig pattern match
        let matched = specimenImages.find(img => {
          const text = decodeURIComponent((img.name || '') + ' ' + (img.url || '')).toLowerCase();
          return (
            text.includes(`fig ${strNum}`) ||
            text.includes(`fig_${strNum}`) ||
            text.includes(`fig-${strNum}`) ||
            text.includes(`fig${strNum}`) ||
            text.includes(`figure ${strNum}`) ||
            text.includes(`figure_${strNum}`) ||
            text.includes(`figure-${strNum}`) ||
            text.includes(`figure${strNum}`)
          );
        });

        // b. Standalone number token match
        if (!matched) {
          matched = specimenImages.find(img => {
            const name = decodeURIComponent(img.name || img.url || '').toLowerCase();
            const baseName = name.split('/').pop().split('?')[0];
            const nameNoExt = baseName.replace(/\.[^/.]+$/, '');
            const numTokens = nameNoExt.split(/[^0-9]+/);
            return numTokens.includes(strNum);
          });
        }

        // c. 1-indexed position fallback
        if (!matched && figNum > 0 && figNum <= specimenImages.length) {
          matched = specimenImages[figNum - 1];
        }

        // d. File code mapping fallback
        if (!matched) {
          const ANACARDIUM_FIG_TO_FILE = {
            1: ['2139', '2148'], 2: ['2148', '9133', '9137'], 3: ['6260'], 4: ['6264'],
            7: ['6276'], 8: ['6281'], 9: ['9131', '8734'], 10: ['9140'], 11: ['9142', '8734'],
            15: ['9145'], 17: ['9149'], 18: ['9151'], 19: ['9152'], 20: ['9154'], 21: ['9159'],
            22: ['9163'], 23: ['9167'], 24: ['9170'], 25: ['8259'], 28: ['8285'], 29: ['8290']
          };
          const targetCodes = ANACARDIUM_FIG_TO_FILE[figNum];
          if (targetCodes) {
            matched = specimenImages.find(img => {
              const text = ((img.name || '') + ' ' + (img.url || '')).toLowerCase();
              return targetCodes.some(code => text.includes(code));
            });
          }
        }

        if (matched) return matched;
      }
    }

    const organLower = (targetOrgan || '').toLowerCase();

    // 2. Search in passed specimenImages array for exact organ match
    if (Array.isArray(specimenImages) && specimenImages.length > 0) {
      if (organLower) {
        const exactMatch = specimenImages.find(img => {
          if (!img || !img.organ) return false;
          const o = img.organ.toLowerCase();
          return o.includes(organLower) || organLower.includes(o);
        });

        if (exactMatch && exactMatch.url) return exactMatch;
      }
      // Fallback to first image in specimenImages
      if (specimenImages[0] && specimenImages[0].url) return specimenImages[0];
    }

    // 3. Extract from plant object directly
    if (plant) {
      const extracted = extractAllPlantImages(plant, specimenImages);
      if (extracted && extracted.length > 0) {
        if (organLower) {
          const exactMatch = extracted.find(img => {
            if (!img || !img.organ) return false;
            const o = img.organ.toLowerCase();
            return o.includes(organLower) || organLower.includes(o);
          });

          if (exactMatch && exactMatch.url) return exactMatch;
        }
        return extracted[0] || null;
      }
    }

    return null;
  }, [plant, specimenImages, targetOrgan, parentFigTag]);
}
