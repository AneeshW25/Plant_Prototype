import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { X, ArrowRight, Camera, ZoomIn, Image as ImageIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import ImageLightboxModal from '../ImageLightboxModal';
import GlossaryTooltip, { canonicalOrgan } from '../detail/GlossaryTooltip';
import AnnotatedImage from '../AnnotatedImage';
import { extractAllPlantImages, getOrganImagesMap, handleImageError, getImageAnnotations } from '../../services/plantService';
import { isPlantOpenable } from '../../utils/taxonomy';

function stripFigCitation(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/\s*\((?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+|[–-][0-9]+)*\)/gi, '')
    .replace(/\b(?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+and\s+[0-9]+|[,\s]+[0-9]+|[–-][0-9]+)*\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/,\s*$/, '');
}

/**
 * Checks whether a field or trait value is considered non-empty.
 * Returns false if null, undefined, empty array, whitespace, or generic placeholder.
 */
function hasValue(val) {
  if (val === null || val === undefined) return false;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === 'string') {
    const cleaned = stripFigCitation(val).trim();
    if (!cleaned) return false;
    const lower = cleaned.toLowerCase();
    if (
      lower === '-' ||
      lower === '—' ||
      lower === 'n/a' ||
      lower === 'na' ||
      lower === 'none' ||
      lower === 'none listed' ||
      lower === 'none recorded' ||
      lower === 'no recorded data'
    ) {
      return false;
    }
    return true;
  }
  return true;
}

/**
 * Retrieves a trait value from an organ dictionary with case-insensitive fallback.
 */
function getOrganTraitValue(plant, organKey, traitKey) {
  if (!plant?.traits) return null;
  const organData = plant.traits[organKey];
  if (!organData) return null;
  if (organData[traitKey] !== undefined) return organData[traitKey];

  // Case-insensitive fallback
  const lowerKey = traitKey.toLowerCase().trim();
  const matchedKey = Object.keys(organData).find(k => k.toLowerCase().trim() === lowerKey);
  return matchedKey ? organData[matchedKey] : null;
}

export default function CompareMatrixTable({
  selectedPlants = [],
  availablePlants = [],
  allTraitSections = [],
  rowFilter = '',
  onSelectPlant,
  onRemovePlant
}) {
  const [showPhotos, setShowPhotos] = useState(true);
  const [organPhotoIdxMap, setOrganPhotoIdxMap] = useState({});
  const [lightboxState, setLightboxState] = useState({
    isOpen: false,
    images: [],
    initialImage: null,
    plantName: '',
    annotations: {},
    imageTitles: {}
  });

  const cycleOrganPhoto = (e, cellKey, delta, total) => {
    e.stopPropagation();
    if (!total || total <= 1) return;
    setOrganPhotoIdxMap(prev => {
      const curr = prev[cellKey] || 0;
      const next = (curr + delta + total) % total;
      return { ...prev, [cellKey]: next };
    });
  };

  const selectOrganPhoto = (e, cellKey, idx) => {
    e.stopPropagation();
    setOrganPhotoIdxMap(prev => ({ ...prev, [cellKey]: idx }));
  };

  const openLightbox = (images, initialUrl, plantName, plantAnnotations = {}, plantImageTitles = {}) => {
    if (!images || images.length === 0) return;
    setLightboxState({
      isOpen: true,
      images: images.map(img => typeof img === 'string' ? { url: img, organ: '', name: '' } : img),
      initialImage: { url: typeof initialUrl === 'string' ? initialUrl : (initialUrl?.url || images[0]?.url) },
      plantName: plantName || '',
      annotations: plantAnnotations || {},
      imageTitles: plantImageTitles || {}
    });
  };

  const closeLightbox = () => {
    setLightboxState(prev => ({ ...prev, isOpen: false }));
  };

  // Pre-calculate extracted image maps for all selected plants
  const plantImagesData = useMemo(() => {
    const allMap = {};
    const organMap = {};
    selectedPlants.forEach(p => {
      allMap[p.id] = extractAllPlantImages(p);
      organMap[p.id] = getOrganImagesMap(p);
    });
    return { allMap, organMap };
  }, [selectedPlants]);

  // Filter helper for row search query
  const matchesRowFilter = (label = '', ...values) => {
    if (!rowFilter || !rowFilter.trim()) return true;
    const q = rowFilter.toLowerCase().trim();
    if (label.toLowerCase().includes(q)) return true;
    return values.some(v => v && String(v).toLowerCase().includes(q));
  };

  // Mapping from morphological section names to organ photo buckets
  const ORGAN_PHOTO_CONFIG = {
    'plant habit': { photoKey: 'habit', photoLabel: 'Habit Photos' },
    'stem & bark': { photoKey: 'stem', photoLabel: 'Stem Photos' },
    'foliage & leaf': { photoKey: 'leaf', photoLabel: 'Leaf Photos' },
    'flower': { photoKey: 'flower', photoLabel: 'Flower Photos' },
    'fruit & seed': { photoKey: 'fruit', photoLabel: 'Fruit Photos' },
    'fruit': { photoKey: 'fruit', photoLabel: 'Fruit Photos' }
  };

  // Helper: check if every selected plant has at least one photo for a given organ key
  const allPlantsHaveOrganPhoto = (photoKey) => {
    if (!showPhotos || !photoKey || !selectedPlants || selectedPlants.length === 0) return false;
    return selectedPlants.every(p => (plantImagesData.organMap[p.id]?.[photoKey] || []).length > 0);
  };

  // 2. Classification rows (must be present in all selected plants)
  const classificationRows = useMemo(() => {
    if (!selectedPlants || selectedPlants.length === 0) return [];
    return [
      { key: 'Family', label: 'Family', getVal: p => p.classification?.family },
      { key: 'Genus', label: 'Genus', getVal: p => p.classification?.genus ? <em>{p.classification.genus}</em> : null, rawVal: p => p.classification?.genus },
      { key: 'Species', label: 'Species', getVal: p => p.classification?.species ? <em>{p.classification.species}</em> : null, rawVal: p => p.classification?.species }
    ].filter(item => {
      const allHaveVal = selectedPlants.every(p => hasValue(item.rawVal ? item.rawVal(p) : item.getVal(p)));
      if (!allHaveVal) return false;
      return matchesRowFilter(`Classification ${item.label}`, ...selectedPlants.map(p => item.rawVal ? item.rawVal(p) : item.getVal(p)));
    });
  }, [selectedPlants, rowFilter]);

  // 3. Phenology rows (must be present in all selected plants)
  const phenologyRows = useMemo(() => {
    if (!selectedPlants || selectedPlants.length === 0) return [];
    return [
      { key: 'Flowering', label: 'Flowering Season', getVal: p => p.floweringSeason },
      { key: 'Fruiting', label: 'Fruiting Season', getVal: p => p.fruitingSeason }
    ].filter(item => {
      const allHaveVal = selectedPlants.every(p => hasValue(item.getVal(p)));
      if (!allHaveVal) return false;
      return matchesRowFilter(`Phenology ${item.label}`, ...selectedPlants.map(p => item.getVal(p)));
    });
  }, [selectedPlants, rowFilter]);

  // 4. Morphological organ trait sections with their matching photo row nested underneath
  const organSectionsData = useMemo(() => {
    if (!selectedPlants || selectedPlants.length === 0) return [];
    const candidateSections = allTraitSections.map(organKey => {
      const traitKeys = [];
      const seen = new Set();
      selectedPlants.forEach(plant => {
        const organData = plant.traits?.[organKey];
        if (organData) {
          Object.keys(organData).forEach(k => {
            const normalized = k.toLowerCase().trim();
            if (!seen.has(normalized)) {
              seen.add(normalized);
              traitKeys.push(k);
            }
          });
        }
      });

      const activeTraits = traitKeys.filter(traitKey => {
        const vals = selectedPlants.map(p => getOrganTraitValue(p, organKey, traitKey));
        const allHaveVal = vals.every(v => hasValue(v));
        if (!allHaveVal) return false;
        return matchesRowFilter(`${organKey} ${traitKey}`, ...vals);
      });

      const photoCfg = ORGAN_PHOTO_CONFIG[organKey.toLowerCase().trim()] || null;
      return { organKey, activeTraits, photoCfg };
    });

    // Assign each photo organ bucket once, preferring sections with shared traits
    const assignedPhotoKeys = new Set();
    const photoHostMap = new Map();
    for (const sec of candidateSections) {
      if (!sec.photoCfg || assignedPhotoKeys.has(sec.photoCfg.photoKey)) continue;
      if (sec.activeTraits.length > 0 && allPlantsHaveOrganPhoto(sec.photoCfg.photoKey)) {
        assignedPhotoKeys.add(sec.photoCfg.photoKey);
        photoHostMap.set(sec.organKey, sec.photoCfg);
      }
    }
    for (const sec of candidateSections) {
      if (!sec.photoCfg || assignedPhotoKeys.has(sec.photoCfg.photoKey)) continue;
      if (allPlantsHaveOrganPhoto(sec.photoCfg.photoKey)) {
        assignedPhotoKeys.add(sec.photoCfg.photoKey);
        photoHostMap.set(sec.organKey, sec.photoCfg);
      }
    }

    const results = [];
    candidateSections.forEach(({ organKey, activeTraits }) => {
      const hostedPhoto = photoHostMap.get(organKey) || null;
      const showPhotoRow =
        Boolean(hostedPhoto) &&
        matchesRowFilter(`${organKey} ${hostedPhoto.photoLabel} photographs photos`);

      if (activeTraits.length > 0 || showPhotoRow) {
        results.push({
          organKey,
          activeTraits,
          photoInfo: showPhotoRow ? hostedPhoto : null
        });
      }
    });
    return results;
  }, [allTraitSections, selectedPlants, plantImagesData, showPhotos, rowFilter]);

  const totalTraitRowsCount =
    classificationRows.length +
    phenologyRows.length +
    organSectionsData.reduce((acc, s) => acc + s.activeTraits.length + (s.photoInfo ? 1 : 0), 0);

  const plantCount = Math.max(1, selectedPlants.length);
  // Guarantee exact 100% table width with proportional column distribution
  const categoryWidth = plantCount === 2 ? '15%' : plantCount === 3 ? '13%' : '12%';
  const traitWidth = plantCount === 2 ? '21%' : plantCount === 3 ? '17%' : '15%';
  const plantWidth = `${(100 - (parseFloat(categoryWidth) + parseFloat(traitWidth))) / plantCount}%`;

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-lg)', boxShadow: '0 20px 50px rgba(0,0,0,0.5)', overflow: 'hidden', width: '100%', boxSizing: 'border-box' }}>
      {/* Controls Bar */}
      <div style={{ padding: '0.85rem 1.25rem', background: 'var(--header-bg)', borderBottom: '1px solid var(--table-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Comparing <strong style={{ color: 'var(--primary-light)' }}>{selectedPlants.length}</strong> species
          </span>
          <span style={{ fontSize: '0.78rem', color: 'var(--accent-teal)', background: 'rgba(20, 184, 166, 0.1)', padding: '2px 8px', borderRadius: '4px', border: '1px solid rgba(20, 184, 166, 0.25)', fontWeight: 500 }}>
            {totalTraitRowsCount} shared {totalTraitRowsCount === 1 ? 'field' : 'fields'} (empty fields hidden)
          </span>

          {/* Toggle Photos Button */}
          <button
            type="button"
            onClick={() => setShowPhotos(prev => !prev)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.25rem 0.65rem',
              background: showPhotos ? 'rgba(20, 184, 166, 0.15)' : 'rgba(255, 255, 255, 0.05)',
              border: showPhotos ? '1px solid var(--accent-teal)' : '1px solid var(--border-glass)',
              color: showPhotos ? 'var(--accent-teal)' : 'var(--text-muted)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
            title={showPhotos ? 'Hide specimen photographs' : 'Show specimen photographs'}
            aria-label="Toggle specimen photos"
          >
            <Camera size={13} />
            <span>Photos {showPhotos ? 'On' : 'Off'}</span>
          </button>
        </div>

        {/* Add More Plants Dropdown */}
        {availablePlants.length > 0 && selectedPlants.length < 4 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>+ Add another plant:</span>
            <select
              value=""
              onChange={(e) => onSelectPlant(e.target.value)}
              style={{
                padding: '0.35rem 0.75rem',
                background: 'var(--modal-bg)',
                border: '1px solid var(--border-glass)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-main)',
                fontSize: '0.82rem',
                cursor: 'pointer'
              }}
              aria-label="Add another plant"
            >
              <option value="" disabled>-- Select plant to add --</option>
              {availablePlants.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.commonName || p.classification?.family})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Matrix Table Viewport - Fits 100% of Screen */}
      <div style={{ width: '100%', overflowX: 'auto', padding: 0, boxSizing: 'border-box' }}>
        <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <colgroup>
            <col style={{ width: categoryWidth }} />
            <col style={{ width: traitWidth }} />
            {selectedPlants.map(p => (
              <col key={p.id} style={{ width: plantWidth }} />
            ))}
          </colgroup>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--table-border)', background: 'var(--table-header-bg)' }}>
              <th style={{ textAlign: 'left', padding: '0.75rem 0.65rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', wordBreak: 'break-word' }}>
                Category
              </th>
              <th style={{ textAlign: 'left', padding: '0.75rem 0.65rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', borderLeft: '1px solid var(--table-border)', wordBreak: 'break-word' }}>
                Trait / Characteristic
              </th>
              {selectedPlants.map((plant, idx) => {
                const plantImages = plantImagesData.allMap[plant.id] || [];
                const primaryImg = plantImages.find(img => (img.organ || '').toLowerCase() === 'habit') || plantImages[0];
                return (
                  <th key={plant.id} style={{ textAlign: 'left', padding: '0.75rem 0.65rem', verticalAlign: 'top', borderLeft: '1px solid var(--table-border)', wordBreak: 'break-word', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                      <span className="family-tag" style={{ position: 'static', fontSize: '0.72rem', padding: '2px 6px' }}>{plant.classification?.family}</span>

                      {/* Remove button */}
                      <button
                        onClick={() => onRemovePlant(plant.id)}
                        title="Remove from matrix"
                        aria-label={`Remove ${plant.name}`}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          padding: '2px',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>

                    {/* Specimen Photo Thumbnail in Column Header */}
                    {showPhotos && primaryImg && (
                      <div
                        onClick={() => openLightbox(plantImages, primaryImg.url, plant.name, plant.annotations, plant.imageTitles)}
                        className="compare-header-photo-wrapper"
                        style={{
                          position: 'relative',
                          width: '100%',
                          aspectRatio: '4 / 3',
                          borderRadius: 'var(--radius-md)',
                          overflow: 'hidden',
                          marginBottom: '0.5rem',
                          cursor: 'pointer',
                          border: '1px solid var(--border-glass)',
                          background: '#000',
                          boxShadow: '0 4px 10px rgba(0,0,0,0.3)'
                        }}
                        title={`Click to inspect ${plant.name} specimen photos (${plantImages.length} available)`}
                      >
                        <AnnotatedImage
                          src={primaryImg.url}
                          alt={`${plant.name} specimen`}
                          annotations={getImageAnnotations(plant.annotations, primaryImg.url)}
                          objectFit="contain"
                          style={{ width: '100%', height: '100%' }}
                          imgStyle={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            display: 'block',
                            transition: 'transform 0.4s ease'
                          }}
                          onError={handleImageError}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            bottom: 0,
                            left: 0,
                            right: 0,
                            background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 100%)',
                            padding: '0.3rem 0.45rem',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: '0.68rem',
                            color: '#ecfdf5',
                            pointerEvents: 'none'
                          }}
                        >
                          <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                            {primaryImg.organ || 'Specimen'}
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '3px', opacity: 0.9 }}>
                            <Camera size={10} /> {plantImages.length}
                          </span>
                        </div>
                        <div
                          className="photo-hover-overlay"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'rgba(5, 150, 105, 0.35)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            opacity: 0,
                            transition: 'opacity 0.2s ease',
                            color: '#ffffff'
                          }}
                        >
                          <span style={{ background: 'rgba(0,0,0,0.75)', padding: '3px 8px', borderRadius: '4px', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                            <ZoomIn size={12} /> Enlarge
                          </span>
                        </div>
                      </div>
                    )}

                    <div style={{ marginBottom: '0.35rem' }}>
                      <select
                        value={plant.id}
                        onChange={(e) => onSelectPlant(e.target.value, idx)}
                        style={{
                          width: '100%',
                          maxWidth: '100%',
                          background: 'transparent',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '4px',
                          color: 'var(--primary-light)',
                          fontFamily: 'var(--font-heading)',
                          fontSize: '0.86rem',
                          fontWeight: 600,
                          padding: '0.2rem 0.35rem',
                          cursor: 'pointer',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                        aria-label={`Swap ${plant.name}`}
                      >
                        <option value={plant.id}>{plant.name}</option>
                        {availablePlants.map(ap => (
                          <option key={ap.id} value={ap.id} disabled={!isPlantOpenable(ap)}>
                            Swap: {ap.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={plant.commonName}>
                      <strong>Common:</strong> {plant.commonName || 'N/A'}
                    </div>

                    {plant.sanskritName && plant.sanskritName !== ' - ' && (
                      <div style={{ fontSize: '0.76rem', color: 'var(--accent-teal)', fontWeight: 500, marginTop: '0.15rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        Sanskrit: {plant.sanskritName}
                      </div>
                    )}

                    {isPlantOpenable(plant) && (
                      <Link
                        to={`/plant/${encodeURIComponent(plant.slug || plant.id)}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          marginTop: '0.5rem',
                          fontSize: '0.76rem',
                          color: 'var(--primary)',
                          textDecoration: 'none',
                          fontWeight: 600
                        }}
                      >
                        View Profile <ArrowRight size={12} />
                      </Link>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {totalTraitRowsCount === 0 ? (
              <tr>
                <td
                  colSpan={2 + selectedPlants.length}
                  style={{
                    textAlign: 'center',
                    padding: '3rem 1.5rem',
                    color: 'var(--text-muted)',
                    background: 'rgba(0,0,0,0.1)'
                  }}
                >
                  <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                    No shared traits found
                  </div>
                  <div style={{ fontSize: '0.85rem', maxWidth: '480px', margin: '0 auto', color: 'var(--text-dim)' }}>
                    {rowFilter
                      ? `No shared characteristics match the filter "${rowFilter}".`
                      : 'None of the recorded characteristics are shared with data across all selected species.'}
                  </div>
                </td>
              </tr>
            ) : (
              <>
                {/* Classification: Family, Genus, Species */}
                {classificationRows.map((rowItem, idx) => (
                  <tr key={`class-${rowItem.key}`} style={{ background: idx % 2 === 0 ? 'var(--table-row-even)' : 'transparent', borderBottom: '1px solid var(--table-border)' }}>
                    {idx === 0 && (
                      <td
                        rowSpan={classificationRows.length}
                        style={{
                          padding: '0.65rem 0.65rem',
                          fontWeight: 600,
                          color: 'var(--primary-light)',
                          verticalAlign: 'top',
                          borderRight: '1px solid var(--table-border)',
                          borderBottom: '1px solid var(--table-border)',
                          background: 'rgba(255, 255, 255, 0.02)',
                          wordBreak: 'break-word'
                        }}
                      >
                        <div style={{ color: 'var(--primary-light)', fontWeight: 600, fontSize: '0.84rem' }}>
                          Classification
                        </div>
                      </td>
                    )}
                    <td style={{ padding: '0.6rem 0.65rem', fontWeight: 500, color: 'var(--text-main)', borderRight: '1px solid var(--table-border)', borderLeft: '1px solid var(--table-border)', verticalAlign: 'top', fontSize: '0.82rem', wordBreak: 'break-word' }}>
                      {rowItem.label}
                    </td>
                    {selectedPlants.map(plant => (
                      <td key={plant.id} style={{ padding: '0.6rem 0.65rem', borderLeft: '1px solid var(--table-border)', verticalAlign: 'top', fontSize: '0.82rem', color: 'var(--text-muted)', wordBreak: 'break-word' }}>
                        {rowItem.getVal(plant)}
                      </td>
                    ))}
                  </tr>
                ))}

                {/* Phenology: Flowering & Fruiting */}
                {phenologyRows.map((rowItem, idx) => (
                  <tr key={`pheno-${rowItem.key}`} style={{ background: idx % 2 === 0 ? 'var(--table-row-even)' : 'transparent', borderBottom: '1px solid var(--table-border)' }}>
                    {idx === 0 && (
                      <td
                        rowSpan={phenologyRows.length}
                        style={{
                          padding: '0.65rem 0.65rem',
                          fontWeight: 600,
                          color: 'var(--accent-teal)',
                          verticalAlign: 'top',
                          borderRight: '1px solid var(--table-border)',
                          borderBottom: '1px solid var(--table-border)',
                          background: 'rgba(255, 255, 255, 0.02)',
                          wordBreak: 'break-word'
                        }}
                      >
                        <div style={{ color: 'var(--accent-teal)', fontWeight: 600, fontSize: '0.84rem' }}>
                          Phenology
                        </div>
                      </td>
                    )}
                    <td style={{ padding: '0.6rem 0.65rem', fontWeight: 500, color: 'var(--text-main)', borderRight: '1px solid var(--table-border)', borderLeft: '1px solid var(--table-border)', verticalAlign: 'top', fontSize: '0.82rem', wordBreak: 'break-word' }}>
                      {rowItem.label}
                    </td>
                    {selectedPlants.map(plant => (
                      <td key={plant.id} style={{ padding: '0.6rem 0.65rem', borderLeft: '1px solid var(--table-border)', verticalAlign: 'top', fontSize: '0.82rem', color: 'var(--text-muted)', wordBreak: 'break-word' }}>
                        {rowItem.getVal(plant)}
                      </td>
                    ))}
                  </tr>
                ))}

                {/* Morphological Organ & Specific Traits + Organ Photos directly underneath each organ */}
                {organSectionsData.map(({ organKey, activeTraits, photoInfo }) => {
                  const totalOrganRows = activeTraits.length + (photoInfo ? 1 : 0);
                  const renderCategoryCell = () => (
                    <td
                      rowSpan={totalOrganRows}
                      style={{
                        padding: '0.65rem 0.65rem',
                        fontWeight: 600,
                        verticalAlign: 'top',
                        borderRight: '1px solid var(--table-border)',
                        borderBottom: '1px solid var(--table-border)',
                        background: 'rgba(255, 255, 255, 0.02)',
                        wordBreak: 'break-word'
                      }}
                    >
                      <div style={{ position: 'sticky', top: '1rem' }}>
                        <div style={{ color: 'var(--primary-light)', fontWeight: 600, fontSize: '0.84rem' }}>
                          {organKey}
                        </div>
                      </div>
                    </td>
                  );

                  return (
                    <React.Fragment key={organKey}>
                      {activeTraits.map((traitKey, idx) => (
                        <tr key={`${organKey}-${traitKey}`} style={{ background: idx % 2 === 0 ? 'var(--table-row-even)' : 'transparent', borderBottom: '1px solid var(--table-border)' }}>
                          {idx === 0 && renderCategoryCell()}
                          <td
                            style={{
                              padding: '0.6rem 0.65rem',
                              fontWeight: 500,
                              color: 'var(--text-main)',
                              borderRight: '1px solid var(--table-border)',
                              borderLeft: '1px solid var(--table-border)',
                              verticalAlign: 'top',
                              fontSize: '0.82rem',
                              wordBreak: 'break-word'
                            }}
                          >
                            {traitKey}
                          </td>
                          {selectedPlants.map(plant => {
                            const val = getOrganTraitValue(plant, organKey, traitKey);
                            return (
                              <td
                                key={plant.id}
                                style={{
                                  padding: '0.6rem 0.65rem',
                                  borderLeft: '1px solid var(--table-border)',
                                  verticalAlign: 'top',
                                  fontSize: '0.82rem',
                                  color: 'var(--text-muted)',
                                  lineHeight: 1.45,
                                  wordBreak: 'break-word'
                                }}
                              >
                                <GlossaryTooltip
                                  text={val}
                                  organKey={canonicalOrgan(organKey)}
                                  traitName={traitKey}
                                  subOrgan={organKey}
                                />
                              </td>
                            );
                          })}
                        </tr>
                      ))}

                      {photoInfo && (
                        <tr key={`${organKey}-photos`} style={{ background: activeTraits.length % 2 === 0 ? 'var(--table-row-even)' : 'transparent', borderBottom: '1px solid var(--table-border)' }}>
                          {activeTraits.length === 0 && renderCategoryCell()}
                          <td
                            style={{
                              padding: '0.6rem 0.65rem',
                              fontWeight: 600,
                              color: 'var(--accent-teal)',
                              borderRight: '1px solid var(--table-border)',
                              borderLeft: '1px solid var(--table-border)',
                              verticalAlign: 'top',
                              fontSize: '0.82rem',
                              wordBreak: 'break-word'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <ImageIcon size={13} color="var(--accent-teal)" />
                              <span>{photoInfo.photoLabel}</span>
                            </div>
                          </td>
                          {selectedPlants.map(plant => {
                            const organPhotos = plantImagesData.organMap[plant.id]?.[photoInfo.photoKey] || [];
                            const cellKey = `${plant.id}:${photoInfo.photoKey}`;
                            const activeIdx = organPhotos.length > 0 ? (organPhotoIdxMap[cellKey] || 0) % organPhotos.length : 0;
                            const activePhotoUrl = organPhotos[activeIdx];
                            const plantAllImgs = plantImagesData.allMap[plant.id] || [];
                            return (
                              <td
                                key={plant.id}
                                style={{
                                  padding: '0.65rem 0.65rem',
                                  borderLeft: '1px solid var(--table-border)',
                                  verticalAlign: 'top'
                                }}
                              >
                                <div
                                  onClick={() => openLightbox(plantAllImgs, activePhotoUrl, plant.name, plant.annotations, plant.imageTitles)}
                                  className="compare-organ-photo-card"
                                  style={{
                                    position: 'relative',
                                    width: '100%',
                                    aspectRatio: '4 / 3',
                                    maxHeight: '230px',
                                    borderRadius: 'var(--radius-md)',
                                    overflow: 'hidden',
                                    cursor: 'pointer',
                                    border: '1px solid var(--border-glass)',
                                    background: '#000',
                                    boxShadow: '0 3px 8px rgba(0,0,0,0.25)'
                                  }}
                                  title={`Click to view ${photoInfo.photoLabel} for ${plant.name} (${activeIdx + 1} of ${organPhotos.length})`}
                                >
                                  <AnnotatedImage
                                    src={activePhotoUrl}
                                    alt={`${plant.name} - ${photoInfo.photoLabel} #${activeIdx + 1}`}
                                    annotations={getImageAnnotations(plant.annotations, activePhotoUrl)}
                                    objectFit="contain"
                                    style={{ width: '100%', height: '100%' }}
                                    imgStyle={{
                                      width: '100%',
                                      height: '100%',
                                      objectFit: 'contain',
                                      display: 'block',
                                      transition: 'transform 0.35s ease'
                                    }}
                                    onError={handleImageError}
                                  />
                                  <div
                                    style={{
                                      position: 'absolute',
                                      bottom: '6px',
                                      right: '6px',
                                      background: 'rgba(0, 0, 0, 0.78)',
                                      backdropFilter: 'blur(4px)',
                                      color: '#ecfdf5',
                                      padding: '2px 7px',
                                      borderRadius: '4px',
                                      fontSize: '0.7rem',
                                      fontFamily: 'var(--font-mono)',
                                      fontWeight: 600,
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      zIndex: 2
                                    }}
                                  >
                                    <Camera size={10} />
                                    <span>{organPhotos.length > 1 ? `${activeIdx + 1}/${organPhotos.length}` : organPhotos.length}</span>
                                  </div>
                                  {organPhotos.length > 1 && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={(e) => cycleOrganPhoto(e, cellKey, -1, organPhotos.length)}
                                        title="Previous photo"
                                        aria-label="Previous photo"
                                        style={{
                                          position: 'absolute',
                                          left: '6px',
                                          top: '50%',
                                          transform: 'translateY(-50%)',
                                          width: '26px',
                                          height: '26px',
                                          borderRadius: '50%',
                                          background: 'rgba(15, 23, 42, 0.85)',
                                          border: '1px solid rgba(255, 255, 255, 0.25)',
                                          color: '#ffffff',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          cursor: 'pointer',
                                          zIndex: 4
                                        }}
                                      >
                                        <ChevronLeft size={14} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => cycleOrganPhoto(e, cellKey, 1, organPhotos.length)}
                                        title="Next photo"
                                        aria-label="Next photo"
                                        style={{
                                          position: 'absolute',
                                          right: '6px',
                                          top: '50%',
                                          transform: 'translateY(-50%)',
                                          width: '26px',
                                          height: '26px',
                                          borderRadius: '50%',
                                          background: 'rgba(15, 23, 42, 0.85)',
                                          border: '1px solid rgba(255, 255, 255, 0.25)',
                                          color: '#ffffff',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          cursor: 'pointer',
                                          zIndex: 4
                                        }}
                                      >
                                        <ChevronRight size={14} />
                                      </button>
                                    </>
                                  )}
                                  <div
                                    className="photo-hover-overlay"
                                    style={{
                                      position: 'absolute',
                                      inset: 0,
                                      background: 'rgba(5, 150, 105, 0.25)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      opacity: 0,
                                      transition: 'opacity 0.2s ease',
                                      color: '#ffffff',
                                      pointerEvents: 'none'
                                    }}
                                  >
                                    <span style={{ background: 'rgba(0,0,0,0.75)', padding: '3px 8px', borderRadius: '4px', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                                      <ZoomIn size={11} /> Zoom
                                    </span>
                                  </div>
                                </div>
                                {organPhotos.length > 1 && (
                                  <div
                                    style={{
                                      display: 'flex',
                                      gap: '0.35rem',
                                      marginTop: '0.4rem',
                                      overflowX: 'auto',
                                      paddingBottom: '2px'
                                    }}
                                  >
                                    {organPhotos.map((url, tIdx) => (
                                      <button
                                        key={tIdx}
                                        type="button"
                                        onClick={(e) => selectOrganPhoto(e, cellKey, tIdx)}
                                        title={`View photo ${tIdx + 1}`}
                                        aria-label={`Select ${photoInfo.photoLabel} ${tIdx + 1}`}
                                        style={{
                                          flex: '0 0 auto',
                                          width: '38px',
                                          height: '30px',
                                          padding: 0,
                                          borderRadius: '4px',
                                          overflow: 'hidden',
                                          border: tIdx === activeIdx ? '2px solid var(--accent-teal)' : '1px solid rgba(255,255,255,0.18)',
                                          background: '#000',
                                          opacity: tIdx === activeIdx ? 1 : 0.6,
                                          cursor: 'pointer'
                                        }}
                                      >
                                        <img
                                          src={url}
                                          alt={`${plant.name} thumb ${tIdx + 1}`}
                                          style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000', display: 'block' }}
                                          loading="lazy"
                                          onError={handleImageError}
                                        />
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Lightbox Modal for Full-Res Image Inspection */}
      <ImageLightboxModal
        isOpen={lightboxState.isOpen}
        onClose={closeLightbox}
        images={lightboxState.images}
        initialImage={lightboxState.initialImage}
        plantName={lightboxState.plantName}
        annotations={lightboxState.annotations}
        imageTitles={lightboxState.imageTitles}
      />
    </div>
  );
}
