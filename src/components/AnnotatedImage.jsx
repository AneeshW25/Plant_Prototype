import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MapPin } from 'lucide-react';
import { lookupBotanicalTerm } from '../utils/botanicalGlossary';
import { computeRenderedImageRect } from '../utils/imageRect';

/**
 * Displays a specimen image with optional morphological annotation pins.
 * When annotations are empty or absent, renders a plain <img> identical to baseline.
 */
export default function AnnotatedImage({
  src,
  alt = '',
  annotations = [],
  alwaysVisible = false,
  objectFit = 'contain',
  className = '',
  style = {},
  imgClassName = '',
  imgStyle = {},
  onError,
  onLoad,
  onDoubleClick,
  draggable = false
}) {
  const safeAnnotations = useMemo(
    () => (Array.isArray(annotations) ? annotations.filter((p) => p && p.label) : []),
    [annotations]
  );

  const hasAnnotations = safeAnnotations.length > 0;

  const [cursorOverlay, setCursorOverlay] = useState(null);
  const [tappedOpen, setTappedOpen] = useState(false);
  const [overlayRect, setOverlayRect] = useState(null);
  const [activePinId, setActivePinId] = useState(null);
  const [tooltipCoords, setTooltipCoords] = useState({ top: 0, left: 0, placement: 'top' });

  const wrapRef = useRef(null);
  const imgRef = useRef(null);
  const overlayRef = useRef(null);
  const pinRefs = useRef(new Map());
  const tooltipRef = useRef(null);
  const lastTouchTimeRef = useRef(0);

  const measureRect = useCallback(() => {
    const imgEl = imgRef.current;
    if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return;

    const computedFit =
      (typeof window !== 'undefined' && window.getComputedStyle(imgEl)?.objectFit) || objectFit;
    const effectiveFit = computedFit === 'cover' ? 'cover' : 'contain';

    const innerRect = computeRenderedImageRect(
      imgEl.clientWidth,
      imgEl.clientHeight,
      imgEl.naturalWidth,
      imgEl.naturalHeight,
      effectiveFit
    );
    if (!innerRect) return;

    setOverlayRect({
      left: imgEl.offsetLeft + innerRect.left,
      top: imgEl.offsetTop + innerRect.top,
      width: innerRect.width,
      height: innerRect.height
    });
  }, [objectFit]);

  useEffect(() => {
    if (!hasAnnotations) return undefined;
    const imgEl = imgRef.current;
    const target = imgEl || wrapRef.current;
    if (!target) return undefined;

    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      measureRect();
    }
    const rafId = requestAnimationFrame(measureRect);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        measureRect();
      });
      observer.observe(target);
      if (wrapRef.current && wrapRef.current !== target) {
        observer.observe(wrapRef.current);
      }
    }
    window.addEventListener('resize', measureRect);

    return () => {
      cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      window.removeEventListener('resize', measureRect);
    };
  }, [hasAnnotations, measureRect, src]);

  const activePin = useMemo(
    () => safeAnnotations.find((p) => p.id === activePinId) || null,
    [safeAnnotations, activePinId]
  );

  const activeGlossaryMatch = useMemo(() => {
    if (!activePin?.term) return null;
    return lookupBotanicalTerm(activePin.term);
  }, [activePin]);

  const shouldShowTooltip = Boolean(
    activePin && (activePin.note || activeGlossaryMatch || activePin.term)
  );

  useEffect(() => {
    if (!shouldShowTooltip || !activePinId) return undefined;

    const updateTooltipPosition = () => {
      const triggerEl = pinRefs.current.get(activePinId);
      if (!triggerEl) return;
      const rect = triggerEl.getBoundingClientRect();
      const cardWidth = 310;
      const cardHeight = tooltipRef.current ? tooltipRef.current.offsetHeight : 130;
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let top;
      let placement = 'top';
      if (rect.top >= cardHeight + 14) {
        top = rect.top - cardHeight - 10;
        placement = 'top';
      } else if (viewportHeight - rect.bottom >= cardHeight + 14) {
        top = rect.bottom + 10;
        placement = 'bottom';
      } else {
        top = Math.max(10, Math.min(viewportHeight - cardHeight - 10, rect.top - cardHeight - 10));
        placement = rect.top >= viewportHeight / 2 ? 'top' : 'bottom';
      }

      let left = rect.left + rect.width / 2 - cardWidth / 2;
      const margin = 12;
      if (left < margin) {
        left = margin;
      } else if (left + cardWidth > viewportWidth - margin) {
        left = viewportWidth - cardWidth - margin;
      }

      setTooltipCoords({ top, left, placement });
    };

    updateTooltipPosition();
    const rafId = requestAnimationFrame(updateTooltipPosition);
    window.addEventListener('scroll', updateTooltipPosition, true);
    window.addEventListener('resize', updateTooltipPosition);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateTooltipPosition, true);
      window.removeEventListener('resize', updateTooltipPosition);
    };
  }, [shouldShowTooltip, activePinId, activePin]);

  useEffect(() => {
    if (!tappedOpen) return undefined;
    const handleOutsideTouch = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setTappedOpen(false);
        setActivePinId(null);
      }
    };
    document.addEventListener('pointerdown', handleOutsideTouch);
    return () => document.removeEventListener('pointerdown', handleOutsideTouch);
  }, [tappedOpen]);

  const updateCursorProximity = useCallback(
    (e) => {
      if (!overlayRect) {
        measureRect();
      }
      const overlayEl = overlayRef.current;
      if (!overlayEl) return;
      const rect = overlayEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      setCursorOverlay({
        xPct: ((e.clientX - rect.left) / rect.width) * 100,
        yPct: ((e.clientY - rect.top) / rect.height) * 100,
        width: rect.width,
        height: rect.height
      });
    },
    [overlayRect, measureRect]
  );

  // Images with no annotations must render identically to baseline
  if (!hasAnnotations) {
    return (
      <img
        src={src}
        alt={alt}
        className={imgClassName || className}
        style={{ ...style, ...imgStyle }}
        onError={onError}
        onLoad={onLoad}
        onDoubleClick={onDoubleClick}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        draggable={draggable}
      />
    );
  }

  const proximityThresholdPx = cursorOverlay
    ? Math.max(58, Math.min(95, Math.min(cursorOverlay.width, cursorOverlay.height) * 0.22))
    : 72;

  const isPinAroundCursor = (pin) => {
    if (!cursorOverlay) return false;
    const dx = ((Number(pin.x) - cursorOverlay.xPct) / 100) * cursorOverlay.width;
    const dy = ((Number(pin.y) - cursorOverlay.yPct) / 100) * cursorOverlay.height;
    return Math.hypot(dx, dy) <= proximityThresholdPx;
  };

  const hasAnyVisiblePin =
    alwaysVisible ||
    tappedOpen ||
    Boolean(activePinId) ||
    Boolean(cursorOverlay && safeAnnotations.some((p) => isPinAroundCursor(p)));

  const handleImgLoad = (e) => {
    measureRect();
    if (typeof onLoad === 'function') onLoad(e);
  };

  const handleWrapTouchEnd = (e) => {
    // Allow tapping a pin directly on touch without immediately collapsing overlay
    if (e.target.closest('.annotated-pin-node')) return;
    lastTouchTimeRef.current = Date.now();
    if (!tappedOpen) {
      e.stopPropagation();
      setTappedOpen(true);
    } else {
      setTappedOpen(false);
      setActivePinId(null);
    }
  };

  const handleWrapClick = (e) => {
    // Suppress synthetic click immediately following touch reveal so user can inspect pins
    if (Date.now() - lastTouchTimeRef.current < 350 && tappedOpen) {
      e.stopPropagation();
    }
  };

  return (
    <div
      ref={wrapRef}
      className={`annotated-image-wrap ${objectFit === 'cover' ? 'fit-cover' : 'fit-contain'} ${
        alwaysVisible ? 'annotated-always-visible' : ''
      } ${className}`.trim()}
      style={style}
      onMouseEnter={updateCursorProximity}
      onMouseMove={updateCursorProximity}
      onMouseLeave={() => {
        setCursorOverlay(null);
        setActivePinId(null);
      }}
      onTouchEnd={handleWrapTouchEnd}
      onClick={handleWrapClick}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onDoubleClick={(e) => {
        if (e.target.closest('.annotation-pin')) return;
        if (typeof onDoubleClick === 'function') onDoubleClick(e);
      }}
      data-protected-image="true"
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        className={imgClassName}
        style={{ objectFit, ...imgStyle }}
        onError={onError}
        onLoad={handleImgLoad}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        draggable={draggable}
      />

      {!hasAnyVisiblePin && (
        <span className="annotated-pins-indicator" aria-hidden="true">
          <MapPin size={11} />
          <span>{safeAnnotations.length}</span>
        </span>
      )}

      {overlayRect && (
        <div
          ref={overlayRef}
          className="annotated-image-overlay"
          style={{
            left: `${overlayRect.left}px`,
            top: `${overlayRect.top}px`,
            width: `${overlayRect.width}px`,
            height: `${overlayRect.height}px`
          }}
        >
          {safeAnnotations.map((pin) => {
            const flipLeft = Number(pin.x) > 70;
            const isActive = activePinId === pin.id;
            const isRevealed =
              alwaysVisible || tappedOpen || isActive || isPinAroundCursor(pin);
            return (
              <button
                key={pin.id}
                type="button"
                ref={(el) => {
                  if (el) pinRefs.current.set(pin.id, el);
                  else pinRefs.current.delete(pin.id);
                }}
                className={`annotation-pin annotated-pin-node ${flipLeft ? 'flip-left' : ''} ${
                  isActive ? 'is-active' : ''
                } ${isRevealed ? 'is-revealed' : ''}`}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                aria-label={`${pin.label}${pin.note ? `: ${pin.note}` : ''}`}
                onMouseEnter={() => setActivePinId(pin.id)}
                onMouseLeave={() => setActivePinId((prev) => (prev === pin.id ? null : prev))}
                onFocus={() => setActivePinId(pin.id)}
                onBlur={() => setActivePinId((prev) => (prev === pin.id ? null : prev))}
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePinId((prev) => (prev === pin.id ? null : pin.id));
                }}
              >
                <span className="annotation-pin-dot" />
                <span className="annotation-pin-chip">{pin.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {shouldShowTooltip &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={tooltipRef}
            className={`glossary-tooltip-card glossary-tooltip-portal annotated-pin-tooltip placement-${tooltipCoords.placement}`}
            style={{
              position: 'fixed',
              top: `${tooltipCoords.top}px`,
              left: `${tooltipCoords.left}px`,
              zIndex: 999999,
              maxWidth: '310px'
            }}
          >
            <div className="tooltip-card-header">
              <strong className="tooltip-term-title">{activePin.label}</strong>
              {activeGlossaryMatch ? (
                <span className="tooltip-cat-badge">{activeGlossaryMatch.term}</span>
              ) : activePin.term ? (
                <span className="tooltip-cat-badge">{activePin.term}</span>
              ) : null}
            </div>
            <div className="tooltip-text-wrapper">
              {activePin.note && (
                <p
                  className="tooltip-definition-text"
                  style={{
                    margin: 0,
                    fontSize: '0.9rem',
                    fontWeight: 500
                  }}
                >
                  {activePin.note}
                </p>
              )}
              {activeGlossaryMatch && (
                <p
                  className="tooltip-definition-text annotated-pin-glossary-def"
                  style={{ margin: 0, fontSize: '0.86rem' }}
                >
                  <strong>{activeGlossaryMatch.term}:</strong> {activeGlossaryMatch.definition}
                </p>
              )}
              {activeGlossaryMatch?.images?.length > 0 && (
                <div className="tooltip-illustration-row" style={{ marginTop: '0.45rem' }}>
                  {activeGlossaryMatch.images.slice(0, 1).map((imgSrc, i) => (
                    <div key={`pin-ill-${i}`} className="tooltip-illustration-box">
                      <img
                        src={imgSrc}
                        alt={`${activeGlossaryMatch.term} illustration`}
                        className="tooltip-illustration-img"
                        draggable={false}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
