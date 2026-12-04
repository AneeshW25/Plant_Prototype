import React, { useState } from 'react';
import { Sparkles, ZoomIn, Eye, CheckCircle2 } from 'lucide-react';
import GlossaryTooltip from './detail/GlossaryTooltip';
import ImageLightboxModal from './ImageLightboxModal';
import { handleImageError, resolveImageUrl } from '../services/plantService';

export default function FamilyDiagnosticFeatures({
  diagnosticTraits = [],
  diagnosticFeaturesWithMedia = [],
  familyName = ''
}) {
  const [lightboxImage, setLightboxImage] = useState(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const hasMediaFeatures = Array.isArray(diagnosticFeaturesWithMedia) && diagnosticFeaturesWithMedia.length > 0;

  // Format images for lightbox modal
  const lightboxImageList = hasMediaFeatures
    ? diagnosticFeaturesWithMedia.map(item => ({
      url: resolveImageUrl(item.imageUrl),
      name: item.caption || item.feature,
      caption: item.caption,
      organ: item.organ,
      species: item.species
    }))
    : [];

  const handleOpenLightbox = (item) => {
    setLightboxImage({
      url: resolveImageUrl(item.imageUrl),
      name: item.caption || item.feature,
      caption: item.caption,
      organ: item.organ,
      species: item.species
    });
    setIsLightboxOpen(true);
  };

  return (
    <div className="family-diagnostic-section">
      <div className="family-diagnostic-header">
        <div className="family-diagnostic-heading-wrap">
          <Sparkles size={16} className="feature-sparkle-icon" />
          <h3 className="family-diagnostic-title">
            Key Diagnostic Botanical Features
          </h3>
        </div>
        <p className="family-diagnostic-subtitle">
          Hover or tap highlighted terms for botanical glossary definitions. Click specimen photos to enlarge.
        </p>
      </div>

      {hasMediaFeatures ? (
        <div className="family-feature-grid">
          {diagnosticFeaturesWithMedia.map((item, idx) => {
            const organKey = item.organ ? item.organ.toLowerCase() : 'morphology';
            const resolvedPrimaryUrl = resolveImageUrl(item.imageUrl);
            const resolvedFallbackUrl = item.fallbackUrl ? resolveImageUrl(item.fallbackUrl) : '';
            const specimenPhotoList = [
              {
                url: resolvedPrimaryUrl,
                organ: organKey,
                name: item.caption,
                caption: item.caption
              }
            ];

            return (
              <article key={idx} className="family-feature-card">
                {/* Specimen Media Thumbnail */}
                <div
                  className="family-feature-media-wrap"
                  onClick={() => handleOpenLightbox(item)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Enlarge specimen photo for ${item.organ}: ${item.feature}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenLightbox(item);
                    }
                  }}
                >
                  <img
                    src={resolvedPrimaryUrl}
                    alt={item.caption || item.feature}
                    className="family-feature-img"
                    loading="lazy"
                    onError={(e) => {
                      if (resolvedFallbackUrl && !e.currentTarget.dataset.usedFallbackUrl && e.currentTarget.src !== resolvedFallbackUrl) {
                        e.currentTarget.dataset.usedFallbackUrl = '1';
                        e.currentTarget.src = resolvedFallbackUrl;
                      } else {
                        handleImageError(e);
                      }
                    }}
                  />
                  <div className="family-feature-img-overlay">
                    <span className="family-feature-zoom-btn">
                      <ZoomIn size={16} />
                      <span>Inspect Photo</span>
                    </span>
                  </div>
                  <span className={`family-feature-organ-badge organ-${organKey}`}>
                    {item.organ}
                  </span>
                </div>

                {/* Feature Description with Interactive Botanical Glossary */}
                <div className="family-feature-body">
                  <div className="family-feature-text">
                    <GlossaryTooltip
                      text={item.feature}
                      organKey={organKey}
                      specimenImages={specimenPhotoList}
                      onOpenLightbox={handleOpenLightbox}
                    />
                  </div>

                  {/* Authentic Specimen Citation */}
                  <div className="family-feature-meta">
                    <span className="family-feature-specimen-label">
                      Specimen: <em>{item.species}</em>
                    </span>
                    <span className="family-feature-caption">
                      {item.caption}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Fallback for families with text traits */
        <div className="traits-chips-wrap">
          {diagnosticTraits.map((trait, idx) => (
            <span key={idx} className="diagnostic-chip">
              <CheckCircle2 size={13} className="diagnostic-check" />
              <span>
                <GlossaryTooltip text={trait} />
              </span>
            </span>
          ))}
        </div>
      )}

      {/* Specimen Photo Fullscreen Lightbox Modal */}
      {isLightboxOpen && (
        <ImageLightboxModal
          isOpen={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          images={lightboxImageList}
          initialImage={lightboxImage}
          plantName={familyName ? `${familyName} Specimen` : 'Botanical Specimen'}
        />
      )}
    </div>
  );
}
