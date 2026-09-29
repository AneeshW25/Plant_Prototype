import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCcw, ExternalLink, Leaf } from 'lucide-react';
import { handleImageError } from '../services/plantService';

export default function ImageLightboxModal({ isOpen, onClose, images = [], initialImage = null, plantName = '' }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);
  const touchStartXRef = useRef(null);

  useEffect(() => {
    if (initialImage && images.length > 0) {
      const idx = images.findIndex(img => img.url === initialImage.url);
      if (idx !== -1) setCurrentIndex(idx);
      else setCurrentIndex(0);
    } else {
      setCurrentIndex(0);
    }
    setZoomLevel(1);
  }, [initialImage, images]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentIndex, images]);

  if (!isOpen || images.length === 0) return null;

  const currentImage = images[currentIndex] || images[0];

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    setZoomLevel(1);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    setZoomLevel(1);
  };

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length === 1) {
      touchStartXRef.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null || !e.changedTouches || e.changedTouches.length === 0) return;
    const diffX = e.changedTouches[0].clientX - touchStartXRef.current;
    if (diffX > 50) {
      handlePrev();
    } else if (diffX < -50) {
      handleNext();
    }
    touchStartXRef.current = null;
  };

  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.35, 3));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.35, 0.7));
  const handleResetZoom = () => setZoomLevel(1);

  return (
    <div 
      className="lightbox-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${plantName} Specimen Image Lightbox`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        backgroundColor: 'rgba(2, 6, 4, 0.94)',
        backdropFilter: 'blur(14px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '1.25rem',
        animation: 'fadeIn 0.2s ease'
      }}
      onClick={(e) => {
        if (e.target.className === 'lightbox-overlay') onClose();
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Lightbox Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-main)', zIndex: 2010 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Leaf size={20} color="var(--accent-teal)" />
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontFamily: 'var(--font-heading)' }}>
              {plantName} — Morphological Specimen
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Organ: <strong style={{ color: 'var(--accent-teal)', textTransform: 'capitalize' }}>{currentImage.organ || 'Specimen'}</strong> ({currentIndex + 1} of {images.length})
            </span>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button
            onClick={handleZoomOut}
            title="Zoom Out"
            aria-label="Zoom Out"
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid var(--border-glass)',
              color: 'var(--text-main)',
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <ZoomOut size={18} />
          </button>

          <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)', minWidth: '42px', textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
            {Math.round(zoomLevel * 100)}%
          </span>

          <button
            onClick={handleZoomIn}
            title="Zoom In"
            aria-label="Zoom In"
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid var(--border-glass)',
              color: 'var(--text-main)',
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <ZoomIn size={18} />
          </button>

          {zoomLevel !== 1 && (
            <button
              onClick={handleResetZoom}
              title="Reset Zoom"
              aria-label="Reset Zoom"
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid var(--border-glass)',
                color: 'var(--accent-teal)',
                padding: '0.35rem 0.65rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                minHeight: '40px'
              }}
            >
              <RotateCcw size={14} /> Reset
            </button>
          )}

          <a
            href={currentImage.url}
            target="_blank"
            rel="noopener noreferrer"
            title="Open Original Image"
            aria-label="Open original image in new tab"
            style={{
              background: 'rgba(20, 184, 166, 0.2)',
              border: '1px solid var(--accent-teal)',
              color: 'var(--accent-teal)',
              padding: '0.35rem 0.75rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.8rem',
              fontWeight: 600,
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              minHeight: '40px'
            }}
          >
            <ExternalLink size={14} /> Original
          </a>

          <button
            onClick={onClose}
            title="Close Lightbox (Esc)"
            aria-label="Close Lightbox Modal"
            style={{
              background: 'rgba(239, 68, 68, 0.2)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              color: '#f87171',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              marginLeft: '0.5rem'
            }}
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div 
        style={{
          flexGrow: 1,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          position: 'relative',
          overflow: 'hidden',
          margin: '1rem 0'
        }}
      >
        {/* Navigation Arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={handlePrev}
              title="Previous Photo (Left Arrow)"
              aria-label="Previous Specimen Photo"
              style={{
                position: 'absolute',
                left: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(0, 0, 0, 0.65)',
                border: '1px solid var(--border-glass)',
                color: 'var(--text-main)',
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                zIndex: 2010,
                backdropFilter: 'blur(4px)'
              }}
            >
              <ChevronLeft size={24} />
            </button>

            <button
              onClick={handleNext}
              title="Next Photo (Right Arrow)"
              aria-label="Next Specimen Photo"
              style={{
                position: 'absolute',
                right: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(0, 0, 0, 0.65)',
                border: '1px solid var(--border-glass)',
                color: 'var(--text-main)',
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                zIndex: 2010,
                backdropFilter: 'blur(4px)'
              }}
            >
              <ChevronRight size={24} />
            </button>
          </>
        )}

        <img
          src={currentImage.url}
          alt={currentImage.name || `${plantName} ${currentImage.organ}`}
          onError={handleImageError}
          style={{
            maxHeight: '75vh',
            maxWidth: '85vw',
            objectFit: 'contain',
            transform: `scale(${zoomLevel})`,
            transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            borderRadius: 'var(--radius-md)',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.8)'
          }}
        />
      </div>

      {/* Thumbnails Row */}
      {images.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', overflowX: 'auto', padding: '0.75rem 0', zIndex: 2010 }}>
          {images.map((img, idx) => (
            <button
              key={idx}
              onClick={() => {
                setCurrentIndex(idx);
                setZoomLevel(1);
              }}
              aria-label={`View photo ${idx + 1}`}
              style={{
                background: 'none',
                border: idx === currentIndex ? '2px solid var(--accent-teal)' : '2px solid transparent',
                borderRadius: 'var(--radius-sm)',
                padding: 0,
                cursor: 'pointer',
                opacity: idx === currentIndex ? 1 : 0.5,
                transition: 'all 0.15s ease',
                overflow: 'hidden',
                minWidth: '44px',
                minHeight: '44px'
              }}
            >
              <img
                src={img.url}
                alt=""
                onError={handleImageError}
                style={{ width: '60px', height: '50px', objectFit: 'cover', display: 'block' }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
