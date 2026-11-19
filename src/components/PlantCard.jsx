import React, { memo } from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Calendar, Sparkles, Layers, Check } from 'lucide-react';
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

function PlantCard({ plant, isCompared = false, onToggleCompare, searchQuery = '', viewMode = 'grid' }) {
  const rawSanskrit = (plant.sanskritName || '').trim();
  const sanskritVal = (rawSanskrit && rawSanskrit !== '-' && rawSanskrit !== '- ') ? rawSanskrit : null;

  const rawCommon = (plant.commonName || '').trim();
  const commonVal = (rawCommon && rawCommon !== '-') ? rawCommon : null;

  const images = extractAllPlantImages(plant);
  const habitImg = images.find(img => (img.organ || '').toLowerCase() === 'habit')?.url;
  const thumbnail = habitImg || images[0]?.url || null;

  const genusName = plant.classification?.genus || '';
  const targetSlug = plant.slug || plant.id;

  // Extract quick morphological traits
  const habitTrait = plant.traits?.['Plant Habit']?.['Habit'] ||
                     plant.traits?.['Stem & Bark']?.['Habit'] ||
                     null;

  return (
    <div className={`plant-card-wrapper ${isCompared ? 'compared-active' : ''} ${viewMode === 'compact' ? 'is-compact' : ''}`}>
      <Link
        to={`/plant/${encodeURIComponent(targetSlug)}`}
        className="plant-card-click-area"
        aria-label={`View botanical profile for ${plant.name}`}
      >
        <article className={`plant-card ${viewMode === 'compact' ? 'is-compact' : ''}`}>
          {/* Specimen Photo Thumbnail Box */}
          <div className="card-image-box">
            {thumbnail ? (
              <img
                src={thumbnail}
                alt={`${plant.name} herbarium specimen`}
                className="card-thumb-img"
                loading="lazy"
                decoding="async"
                onError={handleImageError}
              />
            ) : (
              <div className="card-thumb-placeholder">
                <Leaf size={32} className="placeholder-leaf-icon" />
                <span className="placeholder-label">No Specimen Photo</span>
              </div>
            )}

            <div className="card-image-overlay">
              <span>View Specimen Profile</span>
            </div>
          </div>

          {/* Card Body */}
          <div className="card-content">
            {/* Scientific Name (Primary Hierarchy) */}
            <h3 className="scientific-title">
              <HighlightMatch text={plant.name} query={searchQuery} />
            </h3>

            {/* Genus / Subtitle */}
            {genusName && (
              <div className="card-genus-row">
                <span>Genus: <em>{genusName}</em></span>
              </div>
            )}

            {/* Sanskrit & Common Names Badges */}
            <div className="card-names-stack">
              {sanskritVal && (
                <div className="card-name-pill sanskrit-pill" title={`Sanskrit: ${sanskritVal}`}>
                  <Sparkles size={11} className="sanskrit-icon" />
                  <span className="name-pill-label">संस्कृत:</span>
                  <span className="name-pill-val">
                    <HighlightMatch text={sanskritVal} query={searchQuery} />
                  </span>
                </div>
              )}

              {commonVal && (
                <div className="card-name-pill common-pill" title={`Common Name: ${commonVal}`}>
                  <span className="name-pill-label">Common:</span>
                  <span className="name-pill-val">
                    <HighlightMatch text={commonVal} query={searchQuery} />
                  </span>
                </div>
              )}
            </div>

            {/* Trait & Phenology Chips */}
            {(habitTrait || plant.floweringSeason) && (
              <div className="card-quick-traits">
                {habitTrait && (
                  <span className="quick-trait-chip" title="Growth Habit">
                    <Leaf size={11} /> {habitTrait.replace(/\s*\((?:Fig|Figure)\.?\s*[0-9]+[^)]*\)/gi, '').replace(/\b(?:Fig|Figure)\.?\s*[0-9]+[^\s,;]*/gi, '').split('(')[0].trim()}
                  </span>
                )}
                {plant.floweringSeason && (
                  <span className="quick-trait-chip" title="Flowering Season">
                    <Calendar size={11} /> {plant.floweringSeason}
                  </span>
                )}
              </div>
            )}

            {/* Brief Description Snippet */}
            {plant.description && (
              <p className="card-description-snippet">
                <HighlightMatch text={plant.description} query={searchQuery} />
              </p>
            )}

            {/* Compare Action Button */}
            {onToggleCompare && (
              <div className="card-action-bar" style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className={`btn-card-compare ${isCompared ? 'active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onToggleCompare(plant);
                  }}
                  title={isCompared ? 'Remove from comparison' : 'Add to comparison'}
                  aria-label={isCompared ? `Remove ${plant.name} from comparison` : `Add ${plant.name} to comparison`}
                >
                  {isCompared ? <Check size={13} /> : <Layers size={13} />}
                  <span>{isCompared ? 'In Compare' : 'Compare'}</span>
                </button>
              </div>
            )}
          </div>
        </article>
      </Link>
    </div>
  );
}

export default memo(PlantCard);
