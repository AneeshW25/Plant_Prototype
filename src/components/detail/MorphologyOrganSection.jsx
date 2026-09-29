import React, { useState } from 'react';
import { Info, Sparkles, Search, X, Leaf, Maximize2 } from 'lucide-react';
import { handleImageError } from '../../services/plantService';
import GlossaryTooltip from './GlossaryTooltip';

const ORGAN_CATEGORIES = [
  { key: 'habit', title: 'Habit' },
  { key: 'stem', title: 'Stem & Bark' },
  { key: 'leaf', title: 'Foliage & Leaf' },
  { key: 'flower', title: 'Flower & Inflorescence' },
  { key: 'fruit', title: 'Fruit & Seed' }
];

export default function MorphologyOrganSection({
  plant,
  allSpecimenImages = [],
  handleOpenLightbox
}) {
  const [traitSearchQuery, setTraitSearchQuery] = useState('');
  const [activeOrganTab, setActiveOrganTab] = useState('ALL');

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
    if (!organName) return 'ALL';
    const name = organName.toLowerCase();
    if (name.includes('habit')) return 'habit';
    if (name.includes('stem') || name.includes('bark')) return 'stem';
    if (name.includes('leaf') || name.includes('foliage')) return 'leaf';
    if (name.includes('fruit') || name.includes('seed')) return 'fruit';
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
      name.includes('pistil') ||
      name.includes('carpel') ||
      name.includes('ovary')
    ) return 'flower';
    return 'ALL';
  };

  const getImageBadge = (img, catKey, idx) => {
    return `${catKey} #${idx + 1}`;
  };

  return (
    <div className="detail-section" id="organ-characteristics">
      <div className="organ-section-top-bar">
        <h3 className="section-title">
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

      {/* Organ Navigation Filter Pills */}
      <div className="filter-pills">
        <button
          className={`pill ${activeOrganTab === 'ALL' ? 'active' : ''}`}
          onClick={() => setActiveOrganTab('ALL')}
        >
          All Organs
        </button>
        {ORGAN_CATEGORIES.map(cat => {
          const hasTraits = validOrgans.some(o => getOrganCategory(o.organ) === cat.key);
          const hasImgs = allSpecimenImages.some(img => getOrganCategory(img.organ) === cat.key);
          if (!hasTraits && !hasImgs) return null;

          return (
            <button
              key={cat.key}
              className={`pill ${activeOrganTab === cat.key ? 'active' : ''}`}
              onClick={() => setActiveOrganTab(cat.key)}
            >
              {cat.title}
            </button>
          );
        })}
      </div>

      {/* Organ-by-Organ Side-by-Side Section Cards */}
      <div className="organ-cards-container">
        {ORGAN_CATEGORIES
          .filter(cat => activeOrganTab === 'ALL' || activeOrganTab === cat.key)
          .map(cat => {
            const catTraits = validOrgans.filter(o => getOrganCategory(o.organ) === cat.key);
            const catImages = allSpecimenImages.filter(img => getOrganCategory(img.organ) === cat.key);

            if (catTraits.length === 0 && catImages.length === 0) return null;

            return (
              <div key={cat.key} id={`organ-section-${cat.key}`} className="organ-side-by-side-card">
                <div className="organ-header-row">
                  <div className="organ-header-title">
                    <Sparkles size={18} color="var(--accent-teal)" />
                    <span>{cat.title}</span>
                  </div>
                  {catImages.length > 0 && (
                    <span className="organ-photo-count-badge">
                      {catImages.length} Photo{catImages.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                <div className="organ-side-by-side-grid">
                  {/* Left Column: Specimen Image Cards */}
                  <div className="organ-photos-col">
                    {(() => {
                      const displayImages = catImages.length > 0 ? catImages : allSpecimenImages;

                      if (displayImages.length === 0) {
                        return (
                          <div className="organ-no-photos">
                            <Leaf size={32} color="var(--accent-teal)" style={{ opacity: 0.4 }} />
                            <span>No {cat.title} photos recorded</span>
                          </div>
                        );
                      }

                      const mainCards = displayImages.slice(0, 2);
                      const remainingImages = displayImages.slice(2);

                      return (
                        <div className="organ-photos-stack">
                          {mainCards.map((img, idx) => (
                            <div
                              key={idx}
                              className="organ-specimen-card-item"
                              onClick={() => handleOpenLightbox(img)}
                              title={`Click to view full screen ${img.organ || cat.title} photo`}
                              tabIndex={0}
                              role="button"
                              aria-label={`Open fullscreen view of ${img.organ || cat.title} photo ${idx + 1}`}
                            >
                              <img
                                src={img.url}
                                alt={`${plant.name} ${img.organ || cat.key}`}
                                loading="lazy"
                                decoding="async"
                                onError={handleImageError}
                              />
                              <div className="image-organ-badge">
                                {getImageBadge(img, cat.key, idx)}
                              </div>
                              <div className="image-zoom-overlay">
                                <Maximize2 size={18} />
                                <span>View Fullscreen</span>
                              </div>
                            </div>
                          ))}

                          {remainingImages.length > 0 && (
                            <div className="organ-thumb-strip-container">
                              <div className="thumb-strip-label">
                                More {cat.title} Photos ({remainingImages.length}):
                              </div>
                              <div className="organ-thumb-strip">
                                {remainingImages.map((img, idx) => (
                                  <div
                                    key={idx}
                                    className="organ-thumb-item"
                                    onClick={() => handleOpenLightbox(img)}
                                    title={`Click to expand photo #${mainCards.length + idx + 1}`}
                                  >
                                    <img
                                      src={img.url}
                                      alt={`${plant.name} ${img.organ || cat.key}`}
                                      loading="lazy"
                                      decoding="async"
                                      onError={handleImageError}
                                    />
                                    <div className="organ-thumb-overlay">
                                      <Maximize2 size={12} />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Right Column: Traits Table with Glossary Tooltips */}
                  <div className="organ-traits-col">
                    {catTraits.length > 0 ? (
                      catTraits.map(({ organ, pairs }) => (
                        <div key={organ} className="trait-table-wrapper">
                          {catTraits.length > 1 && (
                            <h5 className="sub-organ-title">{organ}</h5>
                          )}
                          <table className="traits-table">
                            <tbody>
                              {pairs.map(([char, val], i) => (
                                <tr key={char} className={i % 2 === 0 ? 'even-row' : 'odd-row'}>
                                  <td className="trait-key-cell">{char}</td>
                                  <td className="trait-val-cell">
                                    <GlossaryTooltip text={val} organKey={cat.key} />

                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ))
                    ) : (
                      <div className="empty-organ-traits">
                        No specific {cat.title} characteristics recorded in database.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
