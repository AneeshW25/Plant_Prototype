import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { lookupBotanicalTerm, getTermCategory } from '../../utils/botanicalGlossary';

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
 * GlossaryTooltip Component:
 * - Strips out visible (Fig X) citations.
 * - Highlights botanical terms and displays text definitions on hover or tap.
 */
export default function GlossaryTooltip({
  text,
  organKey,
  traitName,
  subOrgan
}) {
  if (!text) return null;
  const rawStr = String(text);

  // Regex to strip figure citations like "(Fig 10)", "(Fig 21)", "(Fig 23, 24)", etc.
  const FIG_CAPTURE_REGEX = /\((?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+|[–-][0-9]+)*\)|\b(?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+|[–-][0-9]+)*\b/gi;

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
 * Displays botanical term and plain-English definition in a floating portal card.
 */
function InteractiveGlossaryWord({
  word,
  match,
  organKey,
  traitName,
  subOrgan
}) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);
  const tooltipRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, placement: 'top' });

  const category = match.category || getTermCategory(match.term, organKey, traitName, subOrgan);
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

  useEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const cardWidth = 350;
      const cardHeight = tooltipRef.current ? tooltipRef.current.offsetHeight : 140;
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
  }, [isOpen]);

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

          {/* Definition Body + Kew Illustration (when available) */}
          <div className={`tooltip-body-grid ${match.images?.length ? 'has-illustration' : ''}`}>
            <div className="tooltip-text-wrapper">
              <span className="tooltip-definition-text">
                {match.definition}
              </span>
            </div>
            {match.images?.length > 0 && (
              <div className="tooltip-illustration-row">
                {match.images.slice(0, 2).map((imgSrc, i) => (
                  <div key={`${match.term}-img-${i}`} className="tooltip-illustration-box">
                    <img
                      src={imgSrc}
                      alt={`${match.term} botanical illustration`}
                      className="tooltip-illustration-img"
                      draggable={false}
                      onLoad={() => window.dispatchEvent(new Event('resize'))}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
