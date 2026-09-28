import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Camera, ExternalLink, Image as ImageIcon } from 'lucide-react';
import { fetchPlantBySlug, getOrganImagesMap, getFolderCandidates, handleImageError, resolveImageUrl } from '../services/plantService';
import { supabase } from '../services/supabaseClient';

export default function PlantImagePage() {
  const { slug, category } = useParams();
  const [plant, setPlant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [organImagesMap, setOrganImagesMap] = useState({});

  useEffect(() => {
    async function loadPlantAndImages() {
      setLoading(true);
      const data = await fetchPlantBySlug(slug);
      setPlant(data);

      if (data) {
        const initialMap = getOrganImagesMap(data, []);
        setOrganImagesMap(initialMap);

        if (supabase) {
          const bucketName = 'plant_images';
          const candidates = getFolderCandidates(data, slug);
          const storageImages = [];

          try {
            const timeoutPromise = new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Storage query timeout')), 2000)
            );

            const queryTask = (async () => {
              for (const folderCandidate of candidates) {
                const { data: subfolders, error: listErr } = await supabase.storage
                  .from(bucketName)
                  .list(folderCandidate);

                if (!listErr && subfolders && subfolders.length > 0) {
                  const organFolders = subfolders.filter(sub => sub.name && !sub.name.startsWith('.'));
                  const targetFolders = organFolders.length > 0
                    ? organFolders
                    : ['habit', 'stem', 'leaf', 'flower', 'fruit'].map(name => ({ name }));

                  await Promise.all(targetFolders.map(async (sub) => {
                    const rawFolderName = sub.name;
                    const organKey = rawFolderName.toLowerCase();

                    const { data: files } = await supabase.storage
                      .from(bucketName)
                      .list(`${folderCandidate}/${rawFolderName}`);

                    if (files && files.length > 0) {
                      files.forEach(file => {
                        if (file.name && !file.name.startsWith('.') && /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(file.name)) {
                          const { data: publicData } = supabase.storage
                            .from(bucketName)
                            .getPublicUrl(`${folderCandidate}/${rawFolderName}/${file.name}`);

                          if (publicData?.publicUrl) {
                            storageImages.push({
                              organ: organKey,
                              url: resolveImageUrl(publicData.publicUrl)
                            });
                          }
                        }
                      });
                    }
                  }));

                  if (storageImages.length > 0) break;
                }
              }
            })();

            await Promise.race([queryTask, timeoutPromise]);
          } catch (e) {
            // Non-blocking timeout fallback
          }

          if (storageImages.length > 0) {
            setOrganImagesMap(getOrganImagesMap(data, storageImages));
          }
        }
      }

      setLoading(false);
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
          </div>

          {currentImageUrl && (
            <a 
              href={currentImageUrl} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="pill active" 
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', textDecoration: 'none' }}
            >
              Open Full Resolution <ExternalLink size={16} />
            </a>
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
                onClick={() => setSelectedIdx(0)}
              >
                {categoryLabels[catKey]} ({count})
              </Link>
            );
          })}
        </div>

        {/* Main Display Image */}
        <div style={{ background: '#000', borderRadius: 'var(--radius-md)', overflow: 'hidden', textAlign: 'center', padding: '1rem', border: '1px solid rgba(255,255,255,0.1)' }}>
          {currentImageUrl ? (
            <img 
              src={currentImageUrl} 
              alt="" 
              style={{ maxWidth: '100%', maxHeight: '600px', objectFit: 'contain', borderRadius: 'var(--radius-sm)' }}
              onError={handleImageError}
            />
          ) : (
            <div style={{ padding: '4rem 1rem', color: 'var(--text-muted)' }}>
              <Camera size={48} style={{ opacity: 0.5, marginBottom: '1rem' }} />
              <h3>No {categoryTitle} Images Uploaded Yet</h3>
              <p style={{ marginTop: '0.5rem', fontSize: '0.88rem' }}>
                Upload image files into <code style={{ color: 'var(--primary-light)' }}>plant_images/{plant.name}/{currentCategoryKey}/</code> in Supabase Storage.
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
              {imageUrls.map((url, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedIdx(index)}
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
                  <img src={url} alt={`Thumbnail ${index + 1}`} style={{ width: '90px', height: '70px', objectFit: 'cover', display: 'block' }} onError={handleImageError} />
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.05)', color: 'var(--text-dim)', fontSize: '0.9rem' }}>
          <strong>Field:</strong> Morphological {categoryTitle} images ({imageUrls.length} total) for <em>{plant.name}</em> ({plant.classification?.family}).
        </div>
      </article>
    </main>
  );
}
