import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, Layers, Tag, CheckSquare, Square, Share2, Printer, Calendar, Check, Download, Copy, X, MessageSquare, Smartphone, Mail, Leaf, Edit3, Trash2 } from 'lucide-react';
import { fetchPlantBySlug, extractAllPlantImages, fetchPlantStorageImages, deleteCustomPlant, isCustomOrModifiedPlant, isStaticCatalogPlant } from '../services/plantService';
import { useAuth } from '../context/AuthContext';
import { PlantProvider } from '../context/PlantContext';
import ImageLightboxModal from '../components/ImageLightboxModal';
import TaxonomicSuggestionModal from '../components/TaxonomicSuggestionModal';
import TaxonomicDescriptionSection from '../components/detail/TaxonomicDescriptionSection';
import MorphologyOrganSection from '../components/detail/MorphologyOrganSection';

export default function PlantDetailPage({ comparedPlantIds = [], onToggleCompare }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { canMail, canModify } = useAuth();
  const [plant, setPlant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isSuggestModalOpen, setIsSuggestModalOpen] = useState(false);

  // Interactive Specimen Lightbox Modal state
  const [lightboxImage, setLightboxImage] = useState(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [storageImages, setStorageImages] = useState([]);

  useEffect(() => {
    async function loadPlantData() {
      setLoading(true);
      setStorageImages([]);
      const data = await fetchPlantBySlug(slug);
      setPlant(data);
      setLoading(false);
    }
    loadPlantData();
  }, [slug]);

  useEffect(() => {
    if (!plant) return;

    let cancelled = false;
    async function loadStorageImages() {
      const fetchedImages = await fetchPlantStorageImages(plant, slug, 2500);
      if (!cancelled && fetchedImages.length > 0) {
        setStorageImages(fetchedImages);
      }
    }

    loadStorageImages();
    return () => {
      cancelled = true;
    };
  }, [slug, plant]);

  const allSpecimenImages = useMemo(() => {
    if (!plant) return [];
    return extractAllPlantImages(plant, storageImages);
  }, [plant, storageImages]);

  const handleOpenLightbox = (img) => {
    setLightboxImage(img);
    setIsLightboxOpen(true);
  };

  if (loading) {
    return (
      <main className="page-container">
        <Link to="/" className="back-nav">
          <ArrowLeft size={18} /> Back to Botanical Catalog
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
        <div className="error-card">
          <h2>Plant Record Not Found</h2>
          <p style={{ color: 'var(--text-muted)', margin: '1rem 0' }}>
            The requested plant "{slug}" does not exist in the database.
          </p>
        </div>
      </main>
    );
  }

  const isCompared = comparedPlantIds.includes(plant.id);

  // Helper to generate full plain text string of the taxonomy record
  const generateTaxonomyText = () => {
    let content = `BOTANICAL TAXONOMY RECORD\n`;
    content += `==========================================\n`;
    content += `Scientific Name: ${plant.name}\n`;
    content += `Common Name: ${plant.commonName || 'N/A'}\n`;
    content += `Sanskrit Name: ${plant.sanskritName || 'N/A'}\n`;
    content += `Family: ${plant.classification?.family || 'N/A'}\n`;
    content += `Genus: ${plant.classification?.genus || 'N/A'}\n`;
    content += `Species: ${plant.classification?.species || 'N/A'}\n`;
    content += `==========================================\n\n`;

    if (plant.etymology) {
      content += `ETYMOLOGY & NAMING:\n${plant.etymology}\n\n`;
    }

    if (plant.floweringSeason || plant.fruitingSeason) {
      content += `PHENOLOGY:\nFlowering: ${plant.floweringSeason || 'N/A'}\nFruiting: ${plant.fruitingSeason || 'N/A'}\n\n`;
    }

    if (plant.synonyms && plant.synonyms.length > 0) {
      content += `SYNONYMS:\n`;
      plant.synonyms.forEach(syn => {
        const name = typeof syn === 'object' ? syn.name : syn;
        const citation = typeof syn === 'object' ? syn.citation : '';
        content += `- ${name} ${citation ? `(in ${citation})` : ''}\n`;
      });
      content += `\n`;
    }

    if (plant.traits) {
      content += `ORGAN-BY-ORGAN CHARACTERISTICS:\n`;
      Object.entries(plant.traits).forEach(([organ, props]) => {
        content += `\n[ ${organ} ]\n`;
        Object.entries(props || {}).forEach(([k, v]) => {
          const cleanVal = String(v).replace(/\s*\((?:Fig|Figure)\.?\s*[0-9]+[^)]*\)/gi, '').trim();
          content += `  * ${k}: ${cleanVal}\n`;
        });
      });
      content += `\n`;
    }

    if (plant.description) {
      content += `TAXONOMIC DESCRIPTION:\n${plant.description}\n`;
    }

    return content;
  };

  const downloadTaxonomyRecord = () => {
    const content = generateTaxonomyText();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (plant.name || 'plant').replace(/[^a-zA-Z0-9]/g, '_');
    link.href = url;
    link.download = `${safeName}_Taxonomy_Record.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const shareFileMobileNative = async () => {
    const content = generateTaxonomyText();
    const safeName = (plant.name || 'plant').replace(/[^a-zA-Z0-9]/g, '_');
    const file = new File([content], `${safeName}_Taxonomy_Record.txt`, { type: 'text/plain' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: plant.name,
          text: `Botanical Taxonomy Record: ${plant.name}`
        });
        return;
      } catch (e) {
        return;
      }
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: plant.name,
          text: `Botanical Taxonomy Record for ${plant.name}`,
          url: window.location.href
        });
      } catch (e) { }
    } else {
      handleCopyLink();
    }
  };

  const handleWhatsAppShare = () => {
    const text = `*Botanical Taxonomy Record: ${plant.name}*\n• Common Name: ${plant.commonName || 'N/A'}\n• Sanskrit: ${plant.sanskritName || 'N/A'}\n• Family: ${plant.classification?.family || 'N/A'}\n\nView full profile: ${window.location.href}`;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
  };

  const handleEmailShare = () => {
    if (!canMail) return;
    setIsShareModalOpen(false);
    setIsSuggestModalOpen(true);
  };

  const targetKey = plant.slug || plant.id;
  const hasCustomOverride = isCustomOrModifiedPlant(targetKey);
  const isStaticPlant = isStaticCatalogPlant(targetKey);

  const handleDeleteOrRevertPlant = async () => {
    if (!canModify) return;
    const promptMsg = isStaticPlant
      ? `Revert custom modifications for "${plant.name}" back to catalog defaults?`
      : `Delete "${plant.name}" from the catalog?`;
    if (!window.confirm(promptMsg)) return;

    deleteCustomPlant(targetKey);
    if (isStaticPlant) {
      const refreshed = await fetchPlantBySlug(slug);
      setPlant(refreshed);
    } else {
      navigate('/');
    }
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(window.location.href);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = window.location.href;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      alert(`Copy link: ${window.location.href}`);
    }
  };

  return (
    <PlantProvider plant={plant} allSpecimenImages={allSpecimenImages} onOpenLightbox={handleOpenLightbox}>
      <main className="page-container">
        {/* Action & Nav Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <Link to="/" className="back-nav" style={{ marginBottom: 0 }}>
            <ArrowLeft size={18} /> Back to Botanical Catalog
          </Link>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {onToggleCompare && (
              <button
                onClick={() => onToggleCompare(plant)}
                style={{
                  background: isCompared ? 'rgba(20, 184, 166, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                  border: isCompared ? '1px solid var(--accent-teal)' : '1px solid var(--border-glass)',
                  color: isCompared ? 'var(--accent-teal)' : 'var(--text-main)',
                  padding: '0.5rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}
              >
                {isCompared ? <CheckSquare size={16} /> : <Square size={16} />}
                <span>{isCompared ? 'In Trait Comparison' : 'Add to Comparison'}</span>
              </button>
            )}

            {canModify && (
              <>
                <Link
                  to={`/edit-plant/${encodeURIComponent(targetKey)}`}
                  style={{
                    background: 'linear-gradient(135deg, var(--primary), var(--accent-teal))',
                    color: '#042f2e',
                    border: 'none',
                    padding: '0.5rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                  }}
                >
                  <Edit3 size={16} /> Modify Plant
                </Link>

                {hasCustomOverride && (
                  <button
                    onClick={handleDeleteOrRevertPlant}
                    style={{
                      background: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      color: '#f87171',
                      padding: '0.5rem 0.9rem',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.85rem',
                      fontWeight: 600
                    }}
                  >
                    <Trash2 size={15} /> {isStaticPlant ? 'Revert Changes' : 'Delete Plant'}
                  </button>
                )}
              </>
            )}

            {canMail && (
              <>
                <button
                  onClick={handleEmailShare}
                  title="Suggest edits, new species, or nomenclature updates to taxonomy.rari@gmail.com"
                  style={{
                    background: 'linear-gradient(135deg, var(--primary), var(--accent-teal))',
                    color: '#042f2e',
                    border: 'none',
                    padding: '0.5rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                  }}
                >
                  <Mail size={16} /> Suggest Edit
                </button>

                <button
                  onClick={() => setIsShareModalOpen(true)}
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid var(--border-glass)',
                    color: 'var(--text-main)',
                    padding: '0.5rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.88rem',
                    fontWeight: 600
                  }}
                >
                  <Share2 size={16} /> Share Record
                </button>
              </>
            )}

            <button
              onClick={() => window.print()}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--border-glass)',
                color: 'var(--text-muted)',
                padding: '0.5rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.85rem'
              }}
            >
              <Printer size={16} /> Print (A4)
            </button>
          </div>
        </div>

        <article className="profile-card">
          {/* Banner */}
          <div className="hero-banner-text-only">
            <div className="detail-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                <span className="family-tag-badge">
                  <Leaf size={14} /> {plant.classification?.family}
                </span>
              </div>

              <h1 className="detail-scientific">{plant.name}</h1>

              <div className="names-box">
                <div className="name-item">
                  <span className="name-label">Sanskrit Name:</span>
                  <span className="name-value sanskrit-val">{plant.sanskritName || 'Not recorded'}</span>
                </div>
                <div className="name-item">
                  <span className="name-label">Common Name:</span>
                  <span className="name-value">{plant.commonName || 'Not recorded'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 1. Etymology */}
          {plant.etymology && (
            <div className="detail-section" style={{ marginTop: '2rem' }}>
              <h3 className="section-title">
                <Sparkles size={20} color="var(--accent-teal)" /> Etymology & Botanical Naming
              </h3>
              <div className="etymology-card-box">
                {plant.etymology}
              </div>
            </div>
          )}

          {/* 2. Classification Hierarchy */}
          <div className="detail-section" style={{ marginTop: '2rem' }}>
            <h3 className="section-title">
              <Layers size={20} color="var(--accent-teal)" /> Taxonomic Hierarchy
            </h3>
            <div className="taxonomy-grid">
              <div className="tax-item">
                <span className="tax-rank">Family</span>
                <span className="tax-val highlight">{plant.classification?.family}</span>
              </div>
              <div className="tax-item">
                <span className="tax-rank">Genus</span>
                <span className="tax-val"><em>{plant.classification?.genus}</em></span>
              </div>
              <div className="tax-item">
                <span className="tax-rank">Species</span>
                <span className="tax-val"><em>{plant.classification?.species}</em></span>
              </div>
            </div>
          </div>

          {/* 3. Synonyms */}
          <div className="detail-section" style={{ marginTop: '2rem' }}>
            <h3 className="section-title">
              <Tag size={20} color="var(--accent-teal)" /> Synonyms & Taxonomy History
            </h3>
            <div className="list-tags">
              {plant.synonyms && plant.synonyms.length > 0 ? (
                plant.synonyms.map((syn, idx) => {
                  const isObj = typeof syn === 'object' && syn !== null;
                  const name = isObj ? syn.name : syn;
                  const citation = isObj ? syn.citation : null;

                  return (
                    <span key={idx} className="list-tag">
                      <span style={{ fontWeight: 600, fontStyle: 'italic' }}>{name}</span>
                      {citation && (
                        <span style={{ fontSize: '0.82rem', opacity: 0.8, color: 'var(--text-dim)' }}>
                          in {citation}
                        </span>
                      )}
                    </span>
                  );
                })
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>No scientific synonyms recorded.</span>
              )}
            </div>
          </div>

          {/* 4. Phenology */}
          {(plant.floweringSeason || plant.fruitingSeason) && (
            <div className="detail-section" style={{ marginTop: '2rem' }}>
              <h3 className="section-title">
                <Calendar size={20} color="var(--accent-teal)" /> Phenology Timeline
              </h3>
              <div className="phenology-box">
                {plant.floweringSeason && (
                  <div className="phenology-item">
                    <span className="phenology-label">Flowering Season:</span>
                    <span className="phenology-val">{plant.floweringSeason}</span>
                  </div>
                )}
                {plant.fruitingSeason && (
                  <div className="phenology-item">
                    <span className="phenology-label">Fruiting Season:</span>
                    <span className="phenology-val">{plant.fruitingSeason}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. Taxonomic Overview & Description (Undivided Narrative Paragraphs) */}
          <TaxonomicDescriptionSection plant={plant} />

          {/* 6. Side-by-Side Morphological Characteristics & Specimen Photos */}
          <MorphologyOrganSection
            plant={plant}
            allSpecimenImages={allSpecimenImages}
            handleOpenLightbox={handleOpenLightbox}
          />
        </article>

        {/* Full-Screen Specimen Lightbox Modal */}
        <ImageLightboxModal
          isOpen={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          images={allSpecimenImages}
          initialImage={lightboxImage}
          plantName={plant.name}
        />

        {/* Mobile & Web Share Options Modal (Botanist Mail Access) */}
        {canMail && isShareModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 1000,
              backgroundColor: 'rgba(0, 0, 0, 0.75)',
              backdropFilter: 'blur(6px)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '1.5rem',
              animation: 'fadeIn 0.2s ease'
            }}
          >
            <div
              style={{
                background: 'var(--modal-bg)',
                border: '1px solid var(--accent-teal)',
                borderRadius: 'var(--radius-lg)',
                width: '100%',
                maxWidth: '520px',
                padding: '1.75rem',
                boxShadow: '0 25px 60px rgba(0,0,0,0.7)',
                position: 'relative'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <Share2 size={22} color="var(--accent-teal)" />
                  <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-main)' }}>
                    Share Taxonomy Record
                  </h3>
                </div>

                <button
                  onClick={() => setIsShareModalOpen(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '4px'
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button
                  onClick={shareFileMobileNative}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.85rem 1.1rem',
                    background: 'rgba(20, 184, 166, 0.12)',
                    border: '1px solid rgba(20, 184, 166, 0.35)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--accent-teal)',
                    cursor: 'pointer',
                    fontSize: '0.92rem',
                    fontWeight: 600,
                    textAlign: 'left'
                  }}
                >
                  <Smartphone size={20} color="var(--accent-teal)" />
                  <div>
                    <div style={{ fontSize: '0.95rem' }}>Share Record File via Mobile Apps</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                      Attach .txt file directly to WhatsApp, Mail, or Files
                    </div>
                  </div>
                </button>

                <button
                  onClick={handleWhatsAppShare}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.85rem 1.1rem',
                    background: 'var(--table-row-even)',
                    border: '1px solid var(--border-glass)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--text-main)',
                    cursor: 'pointer',
                    fontSize: '0.92rem',
                    fontWeight: 600,
                    textAlign: 'left'
                  }}
                >
                  <MessageSquare size={20} color="#25D366" />
                  <div>
                    <div style={{ fontSize: '0.95rem' }}>Share Summary via WhatsApp</div>
                  </div>
                </button>

                <button
                  onClick={handleEmailShare}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.85rem 1.1rem',
                    background: 'var(--table-row-even)',
                    border: '1px solid var(--border-glass)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--text-main)',
                    cursor: 'pointer',
                    fontSize: '0.92rem',
                    fontWeight: 600,
                    textAlign: 'left'
                  }}
                >
                  <Mail size={20} color="var(--accent-teal)" />
                  <div>
                    <div style={{ fontSize: '0.95rem' }}>Suggest Changes via Gmail</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                      Send edit or nomenclature request to taxonomy.rari@gmail.com
                    </div>
                  </div>
                </button>

                <button
                  onClick={handleCopyLink}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.85rem 1.1rem',
                    background: copied ? 'rgba(20, 184, 166, 0.15)' : 'var(--table-row-even)',
                    border: copied ? '1px solid var(--accent-teal)' : '1px solid var(--border-glass)',
                    borderRadius: 'var(--radius-md)',
                    color: copied ? 'var(--accent-teal)' : 'var(--text-main)',
                    cursor: 'pointer',
                    fontSize: '0.92rem',
                    fontWeight: 600,
                    textAlign: 'left'
                  }}
                >
                  {copied ? <Check size={20} color="var(--accent-teal)" /> : <Copy size={20} color="var(--primary-light)" />}
                  <div>
                    <div style={{ fontSize: '0.95rem' }}>{copied ? 'Link Copied!' : 'Copy Web Link'}</div>
                  </div>
                </button>

                <button
                  onClick={downloadTaxonomyRecord}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.85rem 1.1rem',
                    background: 'var(--table-row-even)',
                    border: '1px solid var(--border-glass)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--text-main)',
                    cursor: 'pointer',
                    fontSize: '0.92rem',
                    fontWeight: 600,
                    textAlign: 'left'
                  }}
                >
                  <Download size={20} color="var(--accent-teal)" />
                  <div>
                    <div style={{ fontSize: '0.95rem' }}>Save Text File (.txt)</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Suggest Changes / Add Species Modal -> taxonomy.rari@gmail.com */}
        {canMail && (
          <TaxonomicSuggestionModal
            isOpen={isSuggestModalOpen}
            onClose={() => setIsSuggestModalOpen(false)}
            defaultType="modify"
            plant={plant}
          />
        )}
      </main>
    </PlantProvider>
  );
}
