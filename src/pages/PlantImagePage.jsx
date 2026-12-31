import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Camera, Maximize2, Image as ImageIcon, RotateCcw } from 'lucide-react';
import { fetchPlantBySlug, getOrganImagesMap, fetchPlantStorageImages, handleImageError, getImageAnnotations, getImageTitle } from '../services/plantService';
import { getNextDoubleClickZoom } from '../utils/imageRect';
import AnnotatedImage from '../components/AnnotatedImage';
import ImageLightboxModal from '../components/ImageLightboxModal';

export default function PlantImagePage() {
  const { slug, category } = useParams();
  const [plant, setPlant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [organImagesMap, setOrganImagesMap] = useState({});
  const [zoomLevel, setZoomLevel] = useState(1);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  useEffect(() => {
    async function loadPlantAndImages() {
      setLoading(true);
      const data = await fetchPlantBySlug(slug);
      setPlant(data);

      if (data) {
        const initialMap = getOrganImagesMap(data, []);
        setOrganImagesMap(initialMap);
      }

      setLoading(false);

      if (data) {
        const storageImages = await fetchPlantStorageImages(data, slug, 2000);
        if (storageImages.length > 0) {
          setOrganImagesMap(getOrganImagesMap(data, storageImages));
        }
      }
    }

    loadPlantAndImages();
  }, [slug]);

  if (loading) {
    return (
      <main className="page-container">
        <Link to="/" className="back-nav">
          <ArrowLeft size={18} /> Return to Catalog
        </Link>
        <div style={{ padding: '5rem 1rem', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid rgba(20,184,166,0.2)', borderTopColor: 'var(--accent-teal)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      </main>
    );
  }

  if (!plant) {
    return (
      <main className="page-container">
        <Link to="/" className="back-nav">
          <ArrowLeft size={18} /> Return to Catalog
        </Link>
        <div className="error-card" style={{ padding: '2rem', textAlign: 'center' }}>
          <h2>Plant Record Not Found</h2>
        </div>
      </main>
    );
  }

  const categoryLabels = {
    habit: 'Plant Habit',
    stem: 'Stem & Bark',
    leaf: 'Foliage / Leaf',
    flower: 'Inflorescence / Flower',
    fruit: 'Fruit & Seed'
  };

  const currentCategoryKey = (category || 'flower').toLowerCase();
  const rawUrls = organImagesMap[currentCategoryKey] || [];
  const imageUrls = rawUrls.filter(url => url && typeof url === 'string' && url.trim() !== '' && url.toLowerCase() !== 'null' && url.toLowerCase() !== 'undefined');
  const categoryTitle = categoryLabels[currentCategoryKey] || currentCategoryKey;
  const categories = ['habit', 'stem', 'leaf', 'flower', 'fruit'];
  const currentImageUrl = imageUrls[selectedIdx] || imageUrls[0];
  const currentImageTitle = getImageTitle(plant, currentImageUrl);

  return (
    <main className="page-container" style={{ maxWidth: '950px', margin: '0 auto', padding: '2rem 1rem' }}>
      <Link to={`/plant/${plant.slug || slug}`} className="back-nav" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', textDecoration: 'none', color: 'var(--accent-teal)', fontWeight: 500 }}>
        <ArrowLeft size={18} /> Back to {plant.name}
      </Link>

      <article className="profile-card" style={{ background: 'var(--card-bg)', padding: '2rem', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <span className="family-tag" style={{ position: 'static', display: 'inline-block', marginBottom: '0.5rem' }}>
              {plant.classification?.family} • {categoryTitle} ({imageUrls.length} {imageUrls.length === 1 ? 'Image' : 'Images'})
            </span>
            <h1 style={{ fontSize: '1.75rem', margin: 0 }}>{plant.name}</h1>
            <p style={{ color: 'var(--text-muted)', margin: '0.25rem 0 0 0', fontSize: '0.95rem' }}>
              Sanskrit: <strong>{plant.sanskritName}</strong> | Common: <strong>{plant.commonName}</strong>
            </p>
            {currentImageTitle && (
              <p style={{ color: 'var(--accent-teal)', margin: '0.4rem 0 0 0', fontSize: '0.95rem', fontWeight: 600 }}>
                {currentImageTitle}
              </p>
            )}
          </div>

          {currentImageUrl && (
            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              className="pill active"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', border: 'none', cursor: 'pointer' }}
            >
              View Fullscreen <Maximize2 size={16} />
            </button>
          )}
        </div>

        {/* Quick Category Navigation Bar */}
        <div className="filter-pills" style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {categories.map((catKey) => {
            const count = organImagesMap[catKey]?.length || 0;
            return (
              <Link
                key={catKey}
                to={`/plant/${plant.slug || slug}/image/${catKey}`}
                className={`pill ${currentCategoryKey === catKey ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
                onClick={() => {
                  setSelectedIdx(0);
                  setZoomLevel(1);
                  setZoomOrigin({ x: 50, y: 50 });
                }}
              >
                {categoryLabels[catKey]} ({count})
              </Link>
            );
          })}
        </div>

        {/* Main Display Image */}
        <div
          data-protected-image="true"
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          style={{ position: 'relative', background: '#000', borderRadius: 'var(--radius-md)', overflow: 'hidden', textAlign: 'center', padding: '1rem', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
        >
          {currentImageUrl ? (
            <>
              <div
                onDoubleClick={(e) => {
                  if (e.target.closest('.annotation-pin')) return;
                  const next = getNextDoubleClickZoom(e, zoomLevel, zoomOrigin);
                  setZoomLevel(next.zoomLevel);
                  setZoomOrigin(next.zoomOrigin);
                }}
                title={zoomLevel >= 2.9 ? 'Double-click to reset zoom' : 'Double-click to zoom in'}
                style={{
                  display: 'inline-flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  transform: `scale(${zoomLevel})`,
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                  transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  cursor: zoomLevel >= 2.9 ? 'zoom-out' : 'zoom-in'
                }}
              >
                <AnnotatedImage
                  src={currentImageUrl}
                  alt={currentImageTitle || `${plant.name} - ${categoryTitle}`}
                  annotations={getImageAnnotations(plant?.annotations, currentImageUrl)}
                  objectFit="contain"
                  imgStyle={{ maxWidth: '100%', maxHeight: '600px', objectFit: 'contain', borderRadius: 'var(--radius-sm)', display: 'block' }}
                  onError={handleImageError}
                />
              </div>
              {zoomLevel > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setZoomLevel(1);
                    setZoomOrigin({ x: 50, y: 50 });
                  }}
                  style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    background: 'rgba(15, 23, 42, 0.88)',
                    border: '1px solid rgba(45, 212, 191, 0.45)',
                    color: '#f8fafc',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    zIndex: 6
                  }}
                >
                  <RotateCcw size={13} /> {zoomLevel.toFixed(1)}x Reset
                </button>
              )}
            </>
          ) : (
            <div style={{ padding: '4rem 1rem', color: 'var(--text-muted)' }}>
              <Camera size={48} style={{ opacity: 0.5, marginBottom: '1rem' }} />
              <h3>No {categoryTitle} Images Uploaded Yet</h3>
              <p style={{ marginTop: '0.5rem', fontSize: '0.88rem' }}>
                No specimen images are currently registered for <code style={{ color: 'var(--primary-light)' }}>{plant.name} ({currentCategoryKey})</code>.
              </p>
            </div>
          )}
        </div>

        {/* Thumbnail Selector if Multiple Images exist */}
        {imageUrls.length > 1 && (
          <div style={{ marginTop: '1.5rem' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
              <ImageIcon size={16} color="var(--accent-teal)" /> SELECT IMAGE ({selectedIdx + 1} of {imageUrls.length}):
            </div>
            <div style={{ display: 'flex', gap: '1.25rem', overflowX: 'auto', paddingBottom: '0.75rem' }}>
              {imageUrls.map((url, index) => {
                const thumbTitle = getImageTitle(plant, url);
                return (
                <button
                  key={index}
                  title={thumbTitle || `Image ${index + 1}`}
                  onClick={() => {
                    setSelectedIdx(index);
                    setZoomLevel(1);
                    setZoomOrigin({ x: 50, y: 50 });
                  }}
                  style={{
                    background: 'none',
                    border: selectedIdx === index ? '2px solid var(--accent-teal)' : '2px solid transparent',
                    borderRadius: 'var(--radius-sm)',
                    padding: 0,
                    cursor: 'pointer',
                    overflow: 'hidden',
                    opacity: selectedIdx === index ? 1 : 0.6,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <img src={url} alt={thumbTitle || `Thumbnail ${index + 1}`} draggable={false} style={{ width: '90px', height: '70px', objectFit: 'contain', background: '#000', display: 'block' }} onError={handleImageError} />
                </button>
                );
              })}
            </div>
          </div>
        )}

        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.05)', color: 'var(--text-dim)', fontSize: '0.9rem' }}>
          <strong>Field:</strong> Morphological {categoryTitle} images ({imageUrls.length} total) for <em>{plant.name}</em> ({plant.classification?.family}).
        </div>
      </article>

      <ImageLightboxModal
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        images={imageUrls.map((url, idx) => ({
          url,
          organ: categoryTitle,
          name: `${plant.name} ${categoryTitle} #${idx + 1}`,
          title: getImageTitle(plant, url)
        }))}
        initialImage={currentImageUrl ? { url: currentImageUrl } : null}
        plantName={plant.name}
        annotations={plant.annotations}
        imageTitles={plant.imageTitles}
      />
    </main>
  );
}
