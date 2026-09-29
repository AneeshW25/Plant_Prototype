import React, { memo } from 'react';
import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';
import { extractAllPlantImages, handleImageError } from '../services/plantService';

export function HighlightMatch({ text = '', query = '' }) {
  if (!text) return null;
  if (!query || !query.trim()) return <>{text}</>;

  const q = query.trim();
  const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = String(text).split(new RegExp(`(${escapedQ})`, 'gi'));

  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="search-highlight">{part}</mark>
        ) : (
          part
        )
      )}
    </>
  );
}

function PlantCard({ plant, isCompared = false, searchQuery = '' }) {
  const rawSanskrit = (plant.sanskritName || '').trim();
  const sanskritVal = (rawSanskrit && rawSanskrit !== '-' && rawSanskrit !== '- ') ? rawSanskrit : null;

  const rawCommon = (plant.commonName || '').trim();
  const commonVal = (rawCommon && rawCommon !== '-') ? rawCommon : null;

  const images = extractAllPlantImages(plant);
  const habitImg = images.find(img => (img.organ || '').toLowerCase() === 'habit')?.url;
  const thumbnail = habitImg || images[0]?.url || null;

  const familyName = plant.classification?.family || 'Botanical';
  const targetSlug = plant.slug || plant.id;

  return (
    <div className={`plant-card-wrapper ${isCompared ? 'compared-active' : ''}`}>
      <Link to={`/plant/${encodeURIComponent(targetSlug)}`} className="plant-card-click-area" aria-label={`View detail profile for ${plant.name}`}>
        <div className="plant-card">
          {/* Fixed Aspect Ratio Specimen Image Box */}
          <div className="card-image-box">
            {thumbnail ? (
              <img
                src={thumbnail}
                alt={plant.name}
                className="card-thumb-img"
                loading="lazy"
                decoding="async"
                onError={handleImageError}
              />
            ) : (
              <div className="card-thumb-placeholder">
                <Leaf size={28} className="placeholder-leaf-icon" />
                <span className="placeholder-label">No Specimen Photo</span>
              </div>
            )}
            <span className="card-family-tag">
              {familyName}
            </span>
          </div>

          {/* Card Body */}
          <div className="card-content">
            {/* Scientific Name (Primary Hierarchy) */}
            <h3 className="scientific-title">
              <HighlightMatch text={plant.name} query={searchQuery} />
            </h3>

            {/* Secondary & Tertiary Hierarchy: Sanskrit & Common Names */}
            <div className="card-names-stack">
              {sanskritVal && (
                <div className="card-name-row sanskrit-row">
                  <span className="lang-label">Sanskrit: </span>
                  <span className="lang-value sanskrit-value">
                    <HighlightMatch text={sanskritVal} query={searchQuery} />
                  </span>
                </div>
              )}
              
              {commonVal && (
                <div className="card-name-row common-row">
                  <span className="lang-label">Common: </span>
                  <span className="lang-value common-value">
                    <HighlightMatch text={commonVal} query={searchQuery} />
                  </span>
                </div>
              )}
            </div>

            {/* Description snippet if available */}
            {plant.description && (
              <p className="card-description-snippet">
                <HighlightMatch text={plant.description} query={searchQuery} />
              </p>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
}

export default memo(PlantCard);
