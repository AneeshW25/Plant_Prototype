import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, Layers, Tag, FileText, CheckSquare, Square, Share2, Printer, Leaf, Calendar, Info, Check, Download, Copy, X, MessageSquare, Smartphone, Search, Maximize2, BookOpen } from 'lucide-react';
import { fetchPlantBySlug, extractAllPlantImages } from '../services/plantService';
import { supabase } from '../services/supabaseClient';
import ImageLightboxModal from '../components/ImageLightboxModal';

// Botanical Terms Glossary Dictionary
const BOTANICAL_GLOSSARY = {
  pubescent: 'Covered with soft, short, downy hairs.',
  campanulate: 'Bell-shaped floral corolla structure.',
  drupe: 'Fleshy fruit with a thin skin and central stony endocarp enclosing a seed.',
  cyme: 'A determinate inflorescence in which the terminal flower blooms first.',
  hypocrateriform: 'Salver-shaped corolla with a narrow cylindrical tube opening abruptly into a flat limb.',
  thyrse: 'A dense, compact panicle inflorescence with indeterminate main axis and determinate lateral branches.',
  accrescent: 'Continuing to grow and enlarge after flowering (e.g. fruiting calyx).',
  opposite: 'Leaves arranged in pairs directly opposite each other on the stem node.',
  verticillate: 'Arranged in whorls of three or more around a single stem node.',
  glandular: 'Bearing glands or hairs that secrete resinous, sticky, or fragrant compounds.',
  corolla: 'The collective term for all petals of a flower.',
  calyx: 'The outer protective whorl of sepals enclosing a flower bud.',
  androecium: 'The male reproductive organs of a flower (stamens).',
  gynoecium: 'The female reproductive organs of a flower (carpels/pistil).'
};

export default function PlantDetailPage({ comparedPlantIds = [], onToggleCompare }) {
  const { slug } = useParams();
  const [plant, setPlant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  
  // Interactive Specimen Lightbox Modal state
  const [lightboxImage, setLightboxImage] = useState(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Trait Search & Active Organ Navigation state
  const [traitSearchQuery, setTraitSearchQuery] = useState('');
  const [activeOrganTab, setActiveOrganTab] = useState('ALL');
  const [activeGalleryOrgan, setActiveGalleryOrgan] = useState('ALL');
  const [activeGlossaryTerm, setActiveGlossaryTerm] = useState(null);

  const [storageImages, setStorageImages] = useState([]);

  useEffect(() => {
    async function loadPlantData() {
      setLoading(true);
      const data = await fetchPlantBySlug(slug);
      setPlant(data);
      setLoading(false);
    }
    loadPlantData();
  }, [slug]);

  const fetchStorageImages = async () => {
    if (!supabase || !plant) return;

    const fetchedImages = [];
    const bucketName = 'plant_images';
    const folderCandidate = plant.name || plant.slug || slug;

    try {
      const { data: subfolders } = await supabase.storage
        .from(bucketName)
        .list(folderCandidate);

      const organFolders = (subfolders && subfolders.length > 0)
        ? subfolders.filter(sub => sub.name && !sub.name.startsWith('.'))
        : ['habit', 'stem', 'leaf', 'flower', 'fruit'].map(name => ({ name }));

      await Promise.all(organFolders.map(async (sub) => {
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

              if (publicData?.publicUrl && typeof publicData.publicUrl === 'string' && publicData.publicUrl.toLowerCase() !== 'null' && !publicData.publicUrl.endsWith('/null')) {
                fetchedImages.push({
                  organ: organKey,
                  url: publicData.publicUrl,
                  name: file.name
                });
              }
            }
          });
        }
      }));
    } catch (e) {
      console.warn('Storage list warning:', e);
    }

    if (fetchedImages.length > 0) {
      setStorageImages(fetchedImages);
    }
  };

  useEffect(() => {
    if (plant) {
      fetchStorageImages();
    }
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
          content += `  * ${k}: ${v}\n`;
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
      } catch (e) {}
    } else {
      handleCopyLink();
    }
  };

  const handleWhatsAppShare = () => {
    const text = `🌿 *Botanical Taxonomy Record: ${plant.name}*\n• Common Name: ${plant.commonName || 'N/A'}\n• Sanskrit: ${plant.sanskritName || 'N/A'}\n• Family: ${plant.classification?.family || 'N/A'}\n\nView full profile: ${window.location.href}`;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
  };

  const handleEmailShare = () => {
    const subject = `Botanical Taxonomy Record: ${plant.name}`;
    const body = `${generateTaxonomyText()}\n\nView online at: ${window.location.href}`;
    const mailUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailUrl;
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

  // Process Trait Cards & Trait Filter
  const validOrgans = plant.traits ? Object.entries(plant.traits)
    .map(([organ, rawProps]) => {
      let validPairs = Object.entries(rawProps || {}).filter(
        ([, v]) => v !== null && v !== undefined && String(v).trim() !== ''
      );

      // Trait search filter
      if (traitSearchQuery.trim() !== '') {
        const query = traitSearchQuery.toLowerCase();
        validPairs = validPairs.filter(([k, v]) => 
          k.toLowerCase().includes(query) || String(v).toLowerCase().includes(query) || organ.toLowerCase().includes(query)
        );
      }

      return { organ, pairs: validPairs };
    })
    .filter(item => item.pairs.length > 0) : [];

  const filteredOrganCards = activeOrganTab === 'ALL'
    ? validOrgans
    : validOrgans.filter(item => item.organ.toLowerCase().includes(activeOrganTab.toLowerCase()));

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
      name.includes('gynoecium')
    ) return 'flower';
    return 'ALL';
  };

  const handleOrganCardClick = (organName) => {
    const organKey = getOrganCategory(organName);
    setActiveGalleryOrgan(organKey);

    setTimeout(() => {
      const sectionEl = document.getElementById(`organ-section-${organKey}`) || document.getElementById('specimen-gallery-section');
      if (sectionEl) {
        const yOffset = -90;
        const y = sectionEl.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }, 100);
  };

  // Render text value with interactive Botanical Term Tooltip highlighting
  const renderInteractiveTraitValue = (val) => {
    const text = String(val);
    const words = text.split(/(\s+|[.,;()])/);

    return (
      <span>
        {words.map((word, i) => {
          const cleanWord = word.toLowerCase().replace(/[^a-z]/g, '');
          if (BOTANICAL_GLOSSARY[cleanWord]) {
            const definition = BOTANICAL_GLOSSARY[cleanWord];
            return (
              <span
                key={i}
                style={{
                  textDecoration: 'underline dotted var(--accent-teal)',
                  color: 'var(--accent-teal)',
                  cursor: 'help',
                  fontWeight: 500,
                  position: 'relative'
                }}
                onClick={() => setActiveGlossaryTerm(activeGlossaryTerm === cleanWord ? null : cleanWord)}
                title={`Botanical Term: ${cleanWord.toUpperCase()} — ${definition}`}
              >
                {word}
              </span>
            );
          }
          return word;
        })}
      </span>
    );
  };

  return (
    <main className="page-container">
      {/* Action & Nav Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <Link to="/" className="back-nav" style={{ marginBottom: 0 }}>
          <ArrowLeft size={18} /> Back to Botanical Catalog
        </Link>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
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

          <button
            onClick={() => setIsShareModalOpen(true)}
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
            <Share2 size={16} /> Share Record
          </button>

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

        {/* 5. Interactive Morphological Characteristics & Trait Search */}
        {validOrgans.length > 0 && (
          <div className="detail-section" id="organ-characteristics-section" style={{ marginTop: '2.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <h3 className="section-title" style={{ margin: 0 }}>
                <Info size={20} color="var(--accent-teal)" /> Morphological Characteristics Explorer
              </h3>

              {/* Trait Live Search Input */}
              <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
                <Search style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} size={16} />
                <input
                  type="text"
                  placeholder="Filter traits (e.g. calyx, corolla, opposite)..."
                  value={traitSearchQuery}
                  onChange={(e) => setTraitSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.45rem 2rem 0.45rem 2.4rem',
                    background: 'var(--modal-bg)',
                    border: '1px solid var(--border-glass)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--text-main)',
                    fontSize: '0.85rem',
                    outline: 'none'
                  }}
                />
                {traitSearchQuery && (
                  <button
                    onClick={() => setTraitSearchQuery('')}
                    style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Organ Navigation Bar Pills */}
            <div className="filter-pills" style={{ justifyContent: 'flex-start', marginBottom: '1.25rem' }}>
              <button
                className={`pill ${activeOrganTab === 'ALL' ? 'active' : ''}`}
                onClick={() => setActiveOrganTab('ALL')}
              >
                All Organs ({validOrgans.length})
              </button>
              {validOrgans.map(({ organ, pairs }) => (
                <button
                  key={organ}
                  className={`pill ${activeOrganTab === organ ? 'active' : ''}`}
                  onClick={() => setActiveOrganTab(organ)}
                >
                  {organ} ({pairs.length})
                </button>
              ))}
            </div>

            {/* Botanical Terms Glossary Active Info Banner */}
            {activeGlossaryTerm && (
              <div style={{ background: 'rgba(20, 184, 166, 0.12)', border: '1px solid var(--accent-teal)', padding: '0.85rem 1.1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <BookOpen size={18} color="var(--accent-teal)" />
                  <div>
                    <strong style={{ color: 'var(--accent-teal)', textTransform: 'uppercase', fontSize: '0.85rem' }}>
                      Botanical Glossary: {activeGlossaryTerm}
                    </strong>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-main)', marginTop: '2px' }}>
                      {BOTANICAL_GLOSSARY[activeGlossaryTerm]}
                    </div>
                  </div>
                </div>
                <button onClick={() => setActiveGlossaryTerm(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Organ Trait Cards Grid */}
            {filteredOrganCards.length > 0 ? (
              <div className="organ-traits-grid">
                {filteredOrganCards.map(({ organ, pairs }) => {
                  return (
                    <div 
                      key={organ} 
                      className="organ-card"
                      onClick={() => handleOrganCardClick(organ)}
                      style={{ cursor: 'pointer' }}
                      title={`Click to view ${organ} photos`}
                    >
                      <div className="organ-card-header">
                        <div>
                          <h4>{organ}</h4>
                          <span className="organ-trait-count">
                            {pairs.length} {pairs.length === 1 ? 'trait' : 'traits'}
                          </span>
                        </div>
                      </div>

                      <table className="traits-table">
                        <tbody>
                          {pairs.map(([char, val], i) => (
                            <tr key={char} className={i % 2 === 0 ? 'even-row' : 'odd-row'}>
                              <td className="trait-key-cell">{char}</td>
                              <td className="trait-val-cell">
                                {renderInteractiveTraitValue(val)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--table-row-even)', borderRadius: 'var(--radius-md)' }}>
                No traits found matching keyword "{traitSearchQuery}".
              </div>
            )}
          </div>
        )}

        {/* 6. Description */}
        {plant.description && (
          <div className="detail-section" style={{ marginTop: '2rem' }}>
            <h3 className="section-title">
              <FileText size={20} color="var(--accent-teal)" /> Taxonomic Overview & Description
            </h3>
            <div className={`description-card-box ${plant.description.length > 250 ? 'long-desc' : 'short-desc'}`}>
              <p className="description-text">{plant.description}</p>
            </div>
          </div>
        )}

        {/* 7. Interactive Botanical Specimen Gallery & Lightbox Trigger */}
        {allSpecimenImages.length > 0 && (
          <div className="detail-section" id="specimen-gallery-section" style={{ marginTop: '2.5rem', scrollMarginTop: '90px' }}>
            <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h3 className="section-title" style={{ margin: 0 }}>
                  <Leaf size={20} color="var(--accent-teal)" /> Botanical Specimen Gallery ({allSpecimenImages.length} Photos)
                </h3>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Photos organized by anatomical type (Habit, Stem, Leaf, Flower, Fruit)
                </p>
              </div>

              <button
                onClick={fetchStorageImages}
                title="Refresh specimen images from Supabase Storage"
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid var(--border-glass)',
                  color: 'var(--accent-teal)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}
              >
                🔄 Refresh Storage Bucket
              </button>
            </div>

            {/* Organ Type Filter Pills */}
            <div className="filter-pills" style={{ justifyContent: 'flex-start', marginBottom: '1.25rem' }}>
              <button
                className={`pill ${activeGalleryOrgan === 'ALL' ? 'active' : ''}`}
                onClick={() => setActiveGalleryOrgan('ALL')}
              >
                All Photos ({allSpecimenImages.length})
              </button>
              {['habit', 'stem', 'leaf', 'flower', 'fruit'].map(organ => {
                const count = allSpecimenImages.filter(img => (img.organ || '').toLowerCase() === organ).length;
                if (count === 0) return null;
                return (
                  <button
                    key={organ}
                    className={`pill ${activeGalleryOrgan === organ ? 'active' : ''}`}
                    onClick={() => setActiveGalleryOrgan(organ)}
                    style={{ textTransform: 'capitalize' }}
                  >
                    {organ} ({count})
                  </button>
                );
              })}
            </div>

            {/* Gallery Organized by Organ Title Sections */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {[
                { key: 'habit', title: 'Habit' },
                { key: 'stem', title: 'Stem' },
                { key: 'leaf', title: 'Leaf' },
                { key: 'flower', title: 'Flower' },
                { key: 'fruit', title: 'Fruit' }
              ]
              .filter(sec => activeGalleryOrgan === 'ALL' || activeGalleryOrgan === sec.key)
              .map(sec => {
                const secImages = allSpecimenImages.filter(img => (img.organ || '').toLowerCase() === sec.key);
                if (secImages.length === 0) return null;

                return (
                  <div 
                    key={sec.key} 
                    id={`organ-section-${sec.key}`} 
                    className="organ-photo-section" 
                    style={{ 
                      background: 'rgba(15, 23, 42, 0.4)', 
                      border: '1px solid var(--border-glass)', 
                      borderRadius: 'var(--radius-lg)', 
                      padding: '1.25rem',
                      scrollMarginTop: '90px'
                    }}
                  >
                    <div style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-glass)', paddingBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h4 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--accent-teal)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Sparkles size={16} /> {sec.title}
                      </h4>
                      {activeGalleryOrgan !== 'ALL' && (
                        <button
                          onClick={() => setActiveGalleryOrgan('ALL')}
                          style={{ background: 'none', border: 'none', color: 'var(--accent-teal)', fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'underline' }}
                        >
                          Show All Photos ➔
                        </button>
                      )}
                    </div>

                    <div className="gallery-grid">
                      {secImages.map((img, idx) => (
                        <div 
                          key={idx} 
                          className="gallery-item" 
                          onClick={() => handleOpenLightbox(img)}
                          style={{ cursor: 'pointer', position: 'relative', overflow: 'hidden' }}
                          title={`Click to view full-screen ${img.organ} photo`}
                        >
                          <img src={img.url} alt={`${plant.name} ${img.organ}`} loading="lazy" decoding="async" />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </article>

      {/* Full-Screen Specimen Lightbox Modal */}
      <ImageLightboxModal
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        images={allSpecimenImages}
        initialImage={lightboxImage}
        plantName={plant.name}
      />

      {/* Mobile & Web Share Options Modal */}
      {isShareModalOpen && (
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
    </main>
  );
}
