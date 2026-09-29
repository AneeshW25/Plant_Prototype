import React, { useState, useMemo } from 'react';
import { FileText, Camera, Maximize2, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import GlossaryTooltip from './GlossaryTooltip';
import { handleImageError } from '../../services/plantService';
import { usePlantContext } from '../../context/PlantContext';

const ORGAN_LABELS = {
  habit: { title: 'Habit & Growth', icon: '🌳', color: 'var(--accent-teal)' },
  stem: { title: 'Stem & Bark', icon: '🪵', color: '#f59e0b' },
  leaf: { title: 'Leaf & Foliage', icon: '🍃', color: '#10b981' },
  flower: { title: 'Flower & Inflorescence', icon: '🌸', color: '#ec4899' },
  fruit: { title: 'Fruit & Seed', icon: '🍒', color: '#8b5cf6' }
};

export default function TaxonomicDescriptionSection({
  plant: propPlant,
  allSpecimenImages: propImages,
  handleOpenLightbox: propLightbox
}) {
  const contextData = usePlantContext() || {};
  const plant = propPlant || contextData.plant;
  const allSpecimenImages = propImages || contextData.allSpecimenImages || [];
  const handleOpenLightbox = propLightbox || contextData.onOpenLightbox;

  const [activeCategory, setActiveCategory] = useState(null);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

  if (!plant || !plant.description) return null;

  // Group specimen images by organ category (habit, stem, leaf, flower, fruit)
  const groupedOrgans = useMemo(() => {
    if (!allSpecimenImages || allSpecimenImages.length === 0) return [];

    const categories = ['habit', 'stem', 'leaf', 'flower', 'fruit'];
    const result = [];

    categories.forEach(cat => {
      let imgs = allSpecimenImages.filter(item => {
        if (!item || !item.organ) return false;
        const o = item.organ.toLowerCase();
        if (cat === 'habit') return o.includes('habit');
        if (cat === 'stem') return o.includes('stem') || o.includes('bark');
        if (cat === 'leaf') return o.includes('leaf') || o.includes('foliage');
        if (cat === 'flower') return o.includes('flower') || o.includes('inflorescence') || o.includes('calyx') || o.includes('corolla') || o.includes('petal') || o.includes('sepal') || o.includes('stamen') || o.includes('pistil');
        if (cat === 'fruit') return o.includes('fruit') || o.includes('seed');
        return false;
      });

      // Keep strictly 1 photo for habit
      if (cat === 'habit' && imgs.length > 1) {
        imgs = imgs.slice(0, 1);
      }

      if (imgs.length > 0) {
        result.push({
          category: cat,
          meta: ORGAN_LABELS[cat] || { title: cat, color: 'var(--accent-teal)' },
          images: imgs
        });
      }
    });

    return result;
  }, [allSpecimenImages]);

  // Active organ group selection
  const currentOrganGroup = useMemo(() => {
    if (groupedOrgans.length === 0) return null;
    if (!activeCategory) return groupedOrgans[0];
    return groupedOrgans.find(g => g.category === activeCategory) || groupedOrgans[0];
  }, [groupedOrgans, activeCategory]);

  const totalPhotosCount = useMemo(() => {
    return groupedOrgans.reduce((sum, g) => sum + g.images.length, 0);
  }, [groupedOrgans]);

  const currentPhotos = currentOrganGroup ? currentOrganGroup.images : [];
  const currentPhoto = currentPhotos[selectedPhotoIndex] || currentPhotos[0];

  const handleCategorySwitch = (catKey) => {
    setActiveCategory(catKey);
    setSelectedPhotoIndex(0);
  };

  const handlePrevPhoto = (e) => {
    e.stopPropagation();
    setSelectedPhotoIndex(prev => (prev > 0 ? prev - 1 : currentPhotos.length - 1));
  };

  const handleNextPhoto = (e) => {
    e.stopPropagation();
    setSelectedPhotoIndex(prev => (prev < currentPhotos.length - 1 ? prev + 1 : 0));
  };

  return (
    <div className="detail-section" id="description">
      <h3 className="section-title">
        <FileText size={20} color="var(--accent-teal)" /> Taxonomic Overview & Description
      </h3>

      <div className={`taxonomic-overview-container ${groupedOrgans.length > 0 ? 'has-photos-panel' : ''}`}>
        {/* Main Text Description Box */}
        <div className={`description-card-box ${plant.description.length > 250 ? 'long-desc' : 'short-desc'}`}>
          <div className="desc-card-header">
            <span className="desc-card-badge">
              <Sparkles size={13} /> Botanical Description
            </span>
          </div>

          <p className="description-text">
            <GlossaryTooltip text={plant.description} />
          </p>

          <div className="description-meta-bar">
            <span>Click underlined terms for definitions & specimen photos</span>
            {totalPhotosCount > 0 && (
              <span className="desc-meta-photo-count">
                <Camera size={13} /> {totalPhotosCount} Specimen Photos
              </span>
            )}
          </div>
        </div>

        {/* Suitable Characteristic Specimen Images Side Panel */}
        {groupedOrgans.length > 0 && (
          <div className="description-photos-panel">
            <div className="desc-photos-header">
              <Camera size={16} color="var(--accent-teal)" />
              <span className="desc-photos-title">Morphological Photos</span>
              <span className="desc-photo-total-badge">{totalPhotosCount} Photos</span>
            </div>

            {/* Organ Filter Category Tabs */}
            <div className="desc-organ-tabs">
              {groupedOrgans.map(({ category, meta, images }) => (
                <button
                  key={category}
                  className={`desc-organ-tab-btn ${currentOrganGroup?.category === category ? 'active' : ''}`}
                  onClick={() => handleCategorySwitch(category)}
                  title={`View photos for ${meta.title}`}
                >
                  <span>{meta.title.split('&')[0].trim()}</span>
                  <span className="tab-count-pill">{images.length}</span>
                </button>
              ))}
            </div>

            {/* Main Featured Photo Preview for Active Organ */}
            {currentPhoto && currentOrganGroup && (
              <div className="desc-main-featured-card">
                <div
                  className="desc-featured-img-wrapper"
                  onClick={() => handleOpenLightbox && handleOpenLightbox(currentPhoto)}
                  title="Click to view full screen specimen photo"
                  tabIndex={0}
                  role="button"
                  aria-label={`View full screen photo of ${currentOrganGroup.meta.title}`}
                >
                  <img
                    src={currentPhoto.url}
                    alt={`${plant.name} - ${currentOrganGroup.meta.title}`}
                    loading="lazy"
                    onError={handleImageError}
                  />

                  <div className="desc-photo-badge" style={{ borderColor: currentOrganGroup.meta.color }}>
                    <span>{currentOrganGroup.meta.title}{currentPhotos.length > 1 ? ` #${selectedPhotoIndex + 1} of ${currentPhotos.length}` : ''}</span>
                  </div>

                  {/* Navigation Arrows if multiple photos in active organ category */}
                  {currentPhotos.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="desc-nav-btn prev"
                        onClick={handlePrevPhoto}
                        title="Previous photo"
                        aria-label="Previous specimen photo"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        className="desc-nav-btn next"
                        onClick={handleNextPhoto}
                        title="Next photo"
                        aria-label="Next specimen photo"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </>
                  )}

                  <div className="desc-photo-hover-overlay">
                    <Maximize2 size={16} />
                    <span>View Fullscreen</span>
                  </div>
                </div>

                {/* Thumbnail strip for browsing all photos of active organ category */}
                {currentPhotos.length > 1 && (
                  <div className="desc-thumb-strip-wrapper">
                    <div className="desc-thumb-strip">
                      {currentPhotos.map((img, idx) => (
                        <div
                          key={idx}
                          className={`desc-thumb-item ${idx === selectedPhotoIndex ? 'active' : ''}`}
                          onClick={() => setSelectedPhotoIndex(idx)}
                          title={`Select photo #${idx + 1}`}
                        >
                          <img
                            src={img.url}
                            alt={`Thumbnail ${idx + 1}`}
                            loading="lazy"
                            onError={handleImageError}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
