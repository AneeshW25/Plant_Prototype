import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { X, ArrowRight, Camera, ZoomIn, Image as ImageIcon } from 'lucide-react';
import ImageLightboxModal from '../ImageLightboxModal';
import { extractAllPlantImages, getOrganImagesMap, handleImageError } from '../../services/plantService';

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
  const [lightboxState, setLightboxState] = useState({
    isOpen: false,
    images: [],
    initialImage: null,
    plantName: ''
  });

  const openLightbox = (images, initialUrl, plantName) => {
    if (!images || images.length === 0) return;
    setLightboxState({
      isOpen: true,
      images: images.map(img => typeof img === 'string' ? { url: img, organ: '', name: '' } : img),
      initialImage: { url: typeof initialUrl === 'string' ? initialUrl : (initialUrl?.url || images[0]?.url) },
      plantName: plantName || ''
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

  // 1. Organ photo rows: candidate organ photos, ONLY kept if EVERY plant has at least one photo
  const candidatePhotoOrgans = [
    { key: 'habit', label: 'Habit & Growth Form' },
    { key: 'flower', label: 'Flower & Inflorescence' },
    { key: 'leaf', label: 'Foliage & Leaf' },
    { key: 'fruit', label: 'Fruit & Seed' },
    { key: 'stem', label: 'Stem & Bark' }
  ];

  const photoRows = useMemo(() => {
    if (!showPhotos || !selectedPlants || selectedPlants.length === 0) return [];
    return candidatePhotoOrgans.filter(organ => {
      // Must be present in EVERY selected plant (empty in either plant = removed)
      const allHavePhoto = selectedPlants.every(p => {
        const photos = plantImagesData.organMap[p.id]?.[organ.key] || [];
        return photos.length > 0;
      });
      if (!allHavePhoto) return false;
      return matchesRowFilter(`Photographs Specimen ${organ.label}`);
    });
  }, [showPhotos, selectedPlants, plantImagesData, rowFilter]);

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

  // 4. Morphological organ trait sections (each trait must be present in all selected plants)
  const organSectionsData = useMemo(() => {
    if (!selectedPlants || selectedPlants.length === 0) return [];
    const results = [];
    allTraitSections.forEach(organKey => {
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

      if (activeTraits.length > 0) {
        results.push({ organKey, activeTraits });
      }
    });
    return results;
  }, [allTraitSections, selectedPlants, rowFilter]);

  // 5. Nomenclature rows (must be present in all selected plants)
  const nomenclatureRows = useMemo(() => {
    if (!selectedPlants || selectedPlants.length === 0) return [];
    return [
      {
        key: 'synonyms',
        label: 'Synonyms & Basionyms',
        hasVal: plant => plant.synonyms && plant.synonyms.length > 0,
        render: plant => (
          <ul style={{ margin: 0, paddingLeft: '1rem' }}>
            {plant.synonyms.map((syn, i) => {
              const name = typeof syn === 'object' ? syn.name : syn;
              return <li key={i} style={{ fontStyle: 'italic', wordBreak: 'break-word' }}>{name}</li>;
            })}
          </ul>
        ),
        matches: () => matchesRowFilter('Nomenclature Synonyms', ...selectedPlants.flatMap(p => p.synonyms || []))
      },
      {
        key: 'etymology',
        label: 'Etymology & Naming',
        hasVal: plant => hasValue(plant.etymology),
        render: plant => plant.etymology,
        matches: () => matchesRowFilter('Nomenclature Etymology', ...selectedPlants.map(p => p.etymology || ''))
      }
    ].filter(r => {
      const allHaveVal = selectedPlants.every(p => r.hasVal(p));
      if (!allHaveVal) return false;
      return r.matches();
    });
  }, [selectedPlants, rowFilter]);

  const totalTraitRowsCount =
    (showPhotos ? photoRows.length : 0) +
    classificationRows.length +
    phenologyRows.length +
    organSectionsData.reduce((acc, s) => acc + s.activeTraits.length, 0) +
    nomenclatureRows.length;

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
                        onClick={() => openLightbox(plantImages, primaryImg.url, plant.name)}
                        className="compare-header-photo-wrapper"
                        style={{
                          position: 'relative',
                          width: '100%',
                          aspectRatio: '16 / 10',
                          borderRadius: 'var(--radius-md)',
                          overflow: 'hidden',
                          marginBottom: '0.5rem',
                          cursor: 'pointer',
                          border: '1px solid var(--border-glass)',
                          background: 'rgba(0, 0, 0, 0.4)',
                          boxShadow: '0 4px 10px rgba(0,0,0,0.3)'
                        }}
                        title={`Click to inspect ${plant.name} specimen photos (${plantImages.length} available)`}
                      >
                        <img
                          src={primaryImg.url}
                          alt={`${plant.name} specimen`}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                            transition: 'transform 0.4s ease'
                          }}
                          onError={handleImageError}
                          loading="lazy"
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
                          <option key={ap.id} value={ap.id}>Swap: {ap.name}</option>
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
                {/* Specimen Photographs: Side-by-side visual organ comparison */}
                {showPhotos && photoRows.length > 0 && photoRows.map((organ, idx) => (
                  <tr key={`photo-${organ.key}`} style={{ background: idx % 2 === 0 ? 'var(--table-row-even)' : 'transparent', borderBottom: '1px solid var(--table-border)' }}>
                    {idx === 0 && (
                      <td
                        rowSpan={photoRows.length}
                        style={{
                          padding: '0.65rem 0.65rem',
                          fontWeight: 600,
                          color: 'var(--accent-teal)',
                          verticalAlign: 'top',
                          borderRight: '1px solid var(--table-border)',
                          borderBottom: '1px solid var(--table-border)',
                          background: 'rgba(20, 184, 166, 0.04)',
                          wordBreak: 'break-word'
                        }}
                      >
                        <div style={{ position: 'sticky', top: '1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--accent-teal)', fontWeight: 600, fontSize: '0.84rem' }}>
                            <Camera size={14} />
                            <span>Photographs</span>
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginTop: '0.2rem' }}>
                            {photoRows.length} shared {photoRows.length === 1 ? 'organ' : 'organs'}
                          </div>
                        </div>
                      </td>
                    )}
                    <td
                      style={{
                        padding: '0.6rem 0.65rem',
                        fontWeight: 600,
                        color: 'var(--text-main)',
                        borderRight: '1px solid var(--table-border)',
                        borderLeft: '1px solid var(--table-border)',
                        verticalAlign: 'top',
                        fontSize: '0.82rem',
                        wordBreak: 'break-word'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <ImageIcon size={13} color="var(--accent-teal)" />
                        <span>{organ.label}</span>
                      </div>
                    </td>
                    {selectedPlants.map(plant => {
                      const organPhotos = plantImagesData.organMap[plant.id]?.[organ.key] || [];
                      const firstPhotoUrl = organPhotos[0];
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
                            onClick={() => openLightbox(plantAllImgs, firstPhotoUrl, plant.name)}
                            className="compare-organ-photo-card"
                            style={{
                              position: 'relative',
                              width: '100%',
                              height: '115px',
                              borderRadius: 'var(--radius-md)',
                              overflow: 'hidden',
                              cursor: 'pointer',
                              border: '1px solid var(--border-glass)',
                              background: 'rgba(0, 0, 0, 0.35)',
                              boxShadow: '0 3px 8px rgba(0,0,0,0.2)'
                            }}
                            title={`Click to view ${organ.label} for ${plant.name} (${organPhotos.length} photo${organPhotos.length === 1 ? '' : 's'})`}
                          >
                            <img
                              src={firstPhotoUrl}
                              alt={`${plant.name} - ${organ.label}`}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                display: 'block',
                                transition: 'transform 0.4s ease'
                              }}
                              onError={handleImageError}
                              loading="lazy"
                            />
                            <div
                              style={{
                                position: 'absolute',
                                bottom: '4px',
                                right: '4px',
                                background: 'rgba(0, 0, 0, 0.75)',
                                backdropFilter: 'blur(4px)',
                                color: '#ecfdf5',
                                padding: '1px 6px',
                                borderRadius: '3px',
                                fontSize: '0.68rem',
                                fontWeight: 600,
                                display: 'flex',
                                alignItems: 'center',
                                gap: '3px'
                              }}
                            >
                              <Camera size={10} />
                              <span>{organPhotos.length}</span>
                            </div>
                            <div
                              className="photo-hover-overlay"
                              style={{
                                position: 'absolute',
                                inset: 0,
                                background: 'rgba(5, 150, 105, 0.3)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                opacity: 0,
                                transition: 'opacity 0.2s ease',
                                color: '#ffffff'
                              }}
                            >
                              <span style={{ background: 'rgba(0,0,0,0.7)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}>
                                <ZoomIn size={11} /> Zoom
                              </span>
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}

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

                {/* Morphological Organ & Specific Traits (Habit, Type of Stem, External Shape, etc.) */}
                {organSectionsData.map(({ organKey, activeTraits }) =>
                  activeTraits.map((traitKey, idx) => (
                    <tr key={`${organKey}-${traitKey}`} style={{ background: idx % 2 === 0 ? 'var(--table-row-even)' : 'transparent', borderBottom: '1px solid var(--table-border)' }}>
                      {idx === 0 && (
                        <td
                          rowSpan={activeTraits.length}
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
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginTop: '0.2rem' }}>
                              {activeTraits.length} shared {activeTraits.length === 1 ? 'trait' : 'traits'}
                            </div>
                          </div>
                        </td>
                      )}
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
                        const cleaned = val ? stripFigCitation(val) : '';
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
                            <span>{cleaned}</span>
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}

                {/* Nomenclature: Synonyms & Etymology */}
                {nomenclatureRows.map((rowItem, idx) => (
                  <tr key={`nomen-${rowItem.key}`} style={{ background: idx % 2 === 0 ? 'var(--table-row-even)' : 'transparent', borderBottom: '1px solid var(--table-border)' }}>
                    {idx === 0 && (
                      <td
                        rowSpan={nomenclatureRows.length}
                        style={{
                          padding: '0.65rem 0.65rem',
                          fontWeight: 600,
                          color: 'var(--accent)',
                          verticalAlign: 'top',
                          borderRight: '1px solid var(--table-border)',
                          borderBottom: '1px solid var(--table-border)',
                          background: 'rgba(255, 255, 255, 0.02)',
                          wordBreak: 'break-word'
                        }}
                      >
                        <div style={{ color: 'var(--accent)', fontWeight: 600, fontSize: '0.84rem' }}>
                          Nomenclature
                        </div>
                      </td>
                    )}
                    <td style={{ padding: '0.6rem 0.65rem', fontWeight: 500, color: 'var(--text-main)', borderRight: '1px solid var(--table-border)', borderLeft: '1px solid var(--table-border)', verticalAlign: 'top', fontSize: '0.82rem', wordBreak: 'break-word' }}>
                      {rowItem.label}
                    </td>
                    {selectedPlants.map(plant => (
                      <td key={plant.id} style={{ padding: '0.6rem 0.65rem', borderLeft: '1px solid var(--table-border)', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.45, verticalAlign: 'top', wordBreak: 'break-word' }}>
                        {rowItem.render(plant)}
                      </td>
                    ))}
                  </tr>
                ))}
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
      />
    </div>
  );
}
