import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  Leaf,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  Eye,
  Camera,
  Layers,
  FileText,
  Calendar,
  X,
  BookOpen
} from 'lucide-react';
import { saveCustomPlant } from '../services/plantService';

/**
 * Utility to generate a clean URL slug from botanical scientific name.
 * e.g., "Brugmansia arborea (L.) Sweet" -> "brugmansia-arborea"
 */
function generateSlug(scientificName) {
  if (!scientificName || typeof scientificName !== 'string') return '';
  const withoutParens = scientificName.split('(')[0].trim();
  const binomialWords = withoutParens.split(/\s+/).slice(0, 2).join(' ');
  const base = binomialWords || scientificName;
  return base
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

/**
 * Compresses an image file in the browser using HTML5 Canvas
 * Keeps botanical sharpness while keeping sizes around 150-250 KB.
 */
function compressImageFile(file, maxWidth = 1600, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new window.Image();
      img.src = event.target.result;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxWidth) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxWidth) / height);
            height = maxWidth;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Try webp first, fallback to jpeg
        try {
          const dataUrl = canvas.toDataURL('image/webp', quality);
          resolve(dataUrl);
        } catch {
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image for compression'));
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
  });
}

export default function AddPlantPage() {
  const navigate = useNavigate();

  // Active form section tab
  const [activeTab, setActiveTab] = useState('taxonomy'); // 'taxonomy' | 'morphology' | 'photos' | 'review'

  // Submission & status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // 1. Taxonomy & Nomenclature
  const [scientificName, setScientificName] = useState('');
  const [authorCitation, setAuthorCitation] = useState('');
  const [commonName, setCommonName] = useState('');
  const [sanskritName, setSanskritName] = useState('');
  const [family, setFamily] = useState('');
  const [genus, setGenus] = useState('');
  const [speciesEpithet, setSpeciesEpithet] = useState('');
  const [etymology, setEtymology] = useState('');
  const [synonyms, setSynonyms] = useState([]); // [{ name: '', citation: '' }]

  // 2. Phenology & Overview
  const [floweringSeason, setFloweringSeason] = useState('');
  const [fruitingSeason, setFruitingSeason] = useState('');
  const [overviewDescription, setOverviewDescription] = useState('');

  // 3. Organ Morphology Details
  const [habitDescription, setHabitDescription] = useState('');
  const [stemDescription, setStemDescription] = useState('');
  const [leafDescription, setLeafDescription] = useState('');
  const [inflorescenceDescription, setInflorescenceDescription] = useState('');
  const [calyxDescription, setCalyxDescription] = useState('');
  const [corollaDescription, setCorollaDescription] = useState('');
  const [androeciumDescription, setAndroeciumDescription] = useState('');
  const [gynoeciumDescription, setGynoeciumDescription] = useState('');
  const [fruitDescription, setFruitDescription] = useState('');
  const [seedDescription, setSeedDescription] = useState('');

  // 4. Specimen Photos by Organ
  const [habitImages, setHabitImages] = useState([]);
  const [leafImages, setLeafImages] = useState([]);
  const [flowerImages, setFlowerImages] = useState([]);
  const [fruitImages, setFruitImages] = useState([]);
  const [isProcessingPhotos, setIsProcessingPhotos] = useState(false);

  // Auto-generate species epithet & genus when scientific name changes
  const handleScientificNameChange = (val) => {
    setScientificName(val);
    const words = val.trim().split(/\s+/);
    if (words.length >= 1 && !genus) {
      setGenus(words[0]);
    }
    if (words.length >= 2 && !speciesEpithet) {
      setSpeciesEpithet(words[1]);
    }
  };

  // Synonyms Handlers
  const handleAddSynonym = () => {
    setSynonyms([...synonyms, { name: '', citation: '' }]);
  };

  const handleUpdateSynonym = (index, field, value) => {
    const updated = [...synonyms];
    updated[index][field] = value;
    setSynonyms(updated);
  };

  const handleRemoveSynonym = (index) => {
    setSynonyms(synonyms.filter((_, i) => i !== index));
  };

  // Photo Upload Handler with Auto-Compression
  const handlePhotoFilesSelected = async (organ, files) => {
    if (!files || files.length === 0) return;
    setIsProcessingPhotos(true);
    setErrorMessage('');

    const newUrls = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const compressedDataUrl = await compressImageFile(file);
        newUrls.push(compressedDataUrl);
      } catch (e) {
        console.warn('Could not compress photo:', file.name, e);
      }
    }

    if (organ === 'habit') setHabitImages(prev => [...prev, ...newUrls]);
    if (organ === 'leaf') setLeafImages(prev => [...prev, ...newUrls]);
    if (organ === 'flower') setFlowerImages(prev => [...prev, ...newUrls]);
    if (organ === 'fruit') setFruitImages(prev => [...prev, ...newUrls]);

    setIsProcessingPhotos(false);
  };

  const handleRemovePhoto = (organ, index) => {
    if (organ === 'habit') setHabitImages(prev => prev.filter((_, i) => i !== index));
    if (organ === 'leaf') setLeafImages(prev => prev.filter((_, i) => i !== index));
    if (organ === 'flower') setFlowerImages(prev => prev.filter((_, i) => i !== index));
    if (organ === 'fruit') setFruitImages(prev => prev.filter((_, i) => i !== index));
  };

  // Final Form Submission
  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    setErrorMessage('');

    // Validations
    if (!scientificName.trim()) {
      setErrorMessage('Scientific Name is required.');
      setActiveTab('taxonomy');
      return;
    }
    if (!family.trim()) {
      setErrorMessage('Botanical Family is required.');
      setActiveTab('taxonomy');
      return;
    }
    if (!genus.trim()) {
      setErrorMessage('Genus is required.');
      setActiveTab('taxonomy');
      return;
    }

    setIsSubmitting(true);

    try {
      const fullName = authorCitation
        ? `${scientificName.trim()} ${authorCitation.trim()}`
        : scientificName.trim();
      
      const slug = generateSlug(scientificName);

      // Build traits structure matching botanical taxonomy schema
      const traits = {};
      if (habitDescription) traits.Habit = { Description: habitDescription };
      if (stemDescription) traits.Stem = { Description: stemDescription };
      if (leafDescription) traits.Leaf = { Description: leafDescription };
      if (inflorescenceDescription) traits.Inflorescence = { Description: inflorescenceDescription };
      if (calyxDescription) traits.Calyx = { Description: calyxDescription };
      if (corollaDescription) traits.Corolla = { Description: corollaDescription };
      if (androeciumDescription) traits.Androecium = { Description: androeciumDescription };
      if (gynoeciumDescription) traits.Gynoecium = { Description: gynoeciumDescription };
      if (fruitDescription) traits.Fruit = { Description: fruitDescription };
      if (seedDescription) traits.Seed = { Description: seedDescription };

      // Build complete plant object
      const plantRecord = {
        id: slug,
        slug: slug,
        name: fullName,
        commonName: commonName.trim(),
        sanskritName: sanskritName.trim() || ' - ',
        etymology: etymology.trim(),
        classification: {
          family: family.trim(),
          genus: genus.trim(),
          species: fullName
        },
        synonyms: synonyms.filter(s => s.name.trim()),
        floweringSeason: floweringSeason.trim(),
        fruitingSeason: fruitingSeason.trim(),
        description: overviewDescription.trim() || habitDescription.trim() || `${fullName} in family ${family.trim()}.`,
        traits: traits,
        organFolderImages: {
          habit: habitImages,
          stem: [],
          leaf: leafImages,
          flower: flowerImages,
          fruit: fruitImages
        },
        images: {
          habit: habitImages,
          stem: [],
          leaf: leafImages,
          flower: flowerImages,
          fruit: fruitImages
        },
        createdAt: new Date().toISOString()
      };

      saveCustomPlant(plantRecord);
      setSuccessMessage(`"${fullName}" has been published to the catalog!`);

      setTimeout(() => {
        navigate(`/plant/${slug}`);
      }, 1200);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to save plant record.');
      setIsSubmitting(false);
    }
  };

  const totalPhotosCount = habitImages.length + leafImages.length + flowerImages.length + fruitImages.length;

  return (
    <main className="page-container add-plant-page">
      {/* Top Breadcrumb & Header */}
      <div className="add-plant-header-wrap">
        <Link to="/" className="back-nav">
          <ArrowLeft size={16} /> Back to Catalog
        </Link>
        <div className="add-plant-title-row">
          <div className="add-plant-title-icon">
            <Sparkles size={22} />
          </div>
          <div>
            <div className="add-plant-badge">Admin Specimen Pipeline</div>
            <h1 className="add-plant-page-title">Add New Botanical Monograph</h1>
            <p className="add-plant-page-subtitle">
              Enter structured taxonomic classifications, morphological organ descriptions, and specimen dissection photos.
            </p>
          </div>
        </div>
      </div>

      {/* Notifications */}
      {errorMessage && (
        <div className="add-plant-alert error">
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage('')} className="alert-dismiss-btn">
            <X size={15} />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="add-plant-alert success">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Navigation Step Tabs */}
      <div className="add-plant-tabs-nav" role="tablist">
        <button
          type="button"
          className={`add-plant-tab-btn ${activeTab === 'taxonomy' ? 'active' : ''}`}
          onClick={() => setActiveTab('taxonomy')}
        >
          <BookOpen size={16} />
          <span>1. Taxonomy & Names</span>
        </button>

        <button
          type="button"
          className={`add-plant-tab-btn ${activeTab === 'morphology' ? 'active' : ''}`}
          onClick={() => setActiveTab('morphology')}
        >
          <Leaf size={16} />
          <span>2. Morphology & Organs</span>
        </button>

        <button
          type="button"
          className={`add-plant-tab-btn ${activeTab === 'photos' ? 'active' : ''}`}
          onClick={() => setActiveTab('photos')}
        >
          <Camera size={16} />
          <span>3. Photos ({totalPhotosCount})</span>
        </button>

        <button
          type="button"
          className={`add-plant-tab-btn ${activeTab === 'review' ? 'active' : ''}`}
          onClick={() => setActiveTab('review')}
        >
          <Eye size={16} />
          <span>4. Review & Publish</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="add-plant-form" noValidate>
        {/* ========================================================
            TAB 1: TAXONOMY & NOMENCLATURE
           ======================================================== */}
        {activeTab === 'taxonomy' && (
          <section className="add-plant-section-card">
            <div className="section-card-header">
              <BookOpen size={18} className="section-icon" />
              <div>
                <h2 className="section-card-title">Botanical Taxonomy & Nomenclature</h2>
                <p className="section-card-subtitle">Official botanical classification, authority citation, and etymology.</p>
              </div>
            </div>

            <div className="add-plant-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="sc-name">
                  Scientific Name <span className="req-star">*</span>
                </label>
                <input
                  id="sc-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Brugmansia arborea"
                  value={scientificName}
                  onChange={(e) => handleScientificNameChange(e.target.value)}
                  required
                />
                <span className="field-hint">Binomial botanical name without author.</span>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="author-cit">
                  Author Citation
                </label>
                <input
                  id="author-cit"
                  type="text"
                  className="form-input"
                  placeholder="e.g. (L.) Sweet"
                  value={authorCitation}
                  onChange={(e) => setAuthorCitation(e.target.value)}
                />
                <span className="field-hint">Botanical authority initials or abbreviation.</span>
              </div>
            </div>

            <div className="add-plant-grid-3">
              <div className="form-group">
                <label className="form-label" htmlFor="family-name">
                  Family <span className="req-star">*</span>
                </label>
                <input
                  id="family-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Solanaceae Juss."
                  value={family}
                  onChange={(e) => setFamily(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="genus-name">
                  Genus <span className="req-star">*</span>
                </label>
                <input
                  id="genus-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Brugmansia Pers."
                  value={genus}
                  onChange={(e) => setGenus(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="species-ep">
                  Species Epithet
                </label>
                <input
                  id="species-ep"
                  type="text"
                  className="form-input"
                  placeholder="e.g. arborea"
                  value={speciesEpithet}
                  onChange={(e) => setSpeciesEpithet(e.target.value)}
                />
              </div>
            </div>

            <div className="add-plant-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="common-name">
                  Common / English Names
                </label>
                <input
                  id="common-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Angel's Trumpet, Thorn Apple"
                  value={commonName}
                  onChange={(e) => setCommonName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="sanskrit-name">
                  Sanskrit Name
                </label>
                <input
                  id="sanskrit-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Dhattura or - if none"
                  value={sanskritName}
                  onChange={(e) => setSanskritName(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="etymology">
                Etymology (Derivation of Names)
              </label>
              <textarea
                id="etymology"
                className="form-textarea"
                rows="3"
                placeholder="The genus Brugmansia is named after Sebald Justin Brugmans (1763–1819)..."
                value={etymology}
                onChange={(e) => setEtymology(e.target.value)}
              />
            </div>

            {/* Synonyms Repeater */}
            <div className="synonyms-block">
              <div className="synonyms-header">
                <div>
                  <h3 className="sub-title">Botanical Synonyms</h3>
                  <p className="sub-desc">Historical names and published literature citations.</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddSynonym}
                  className="btn-add-synonym"
                >
                  <Plus size={14} /> Add Synonym
                </button>
              </div>

              {synonyms.length === 0 ? (
                <div className="empty-repeater-box">
                  No synonyms added yet. Click &quot;Add Synonym&quot; to include historical basionyms.
                </div>
              ) : (
                <div className="synonyms-list">
                  {synonyms.map((syn, idx) => (
                    <div key={idx} className="synonym-row">
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Synonym name (e.g. Datura arborea L.)"
                        value={syn.name}
                        onChange={(e) => handleUpdateSynonym(idx, 'name', e.target.value)}
                      />
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Citation (e.g. Sp. Pl.: 179 (1753))"
                        value={syn.citation}
                        onChange={(e) => handleUpdateSynonym(idx, 'citation', e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSynonym(idx)}
                        className="btn-remove-row"
                        title="Remove synonym"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="form-step-actions">
              <button
                type="button"
                className="btn-step-next"
                onClick={() => setActiveTab('morphology')}
              >
                Proceed to Morphology &gt;
              </button>
            </div>
          </section>
        )}

        {/* ========================================================
            TAB 2: MORPHOLOGY & ORGANS
           ======================================================== */}
        {activeTab === 'morphology' && (
          <section className="add-plant-section-card">
            <div className="section-card-header">
              <Leaf size={18} className="section-icon" />
              <div>
                <h2 className="section-card-title">Morphological Monograph Descriptions</h2>
                <p className="section-card-subtitle">Phenology, habit, and detailed organ anatomy.</p>
              </div>
            </div>

            <div className="add-plant-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="fl-season">
                  Flowering Season
                </label>
                <input
                  id="fl-season"
                  type="text"
                  className="form-input"
                  placeholder="e.g. May–June, December, January–March"
                  value={floweringSeason}
                  onChange={(e) => setFloweringSeason(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="fr-season">
                  Fruiting Season
                </label>
                <input
                  id="fr-season"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Throughout the year, June–August"
                  value={fruitingSeason}
                  onChange={(e) => setFruitingSeason(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="overview-desc">
                General Overview & Habit
              </label>
              <textarea
                id="overview-desc"
                className="form-textarea"
                rows="3"
                placeholder="Large woody perennial shrub or small tree up to 3–5 m in height, branching profusely..."
                value={overviewDescription}
                onChange={(e) => setOverviewDescription(e.target.value)}
              />
            </div>

            <div className="organ-fields-grid">
              <div className="form-group">
                <label className="form-label">Stem & Bark</label>
                <textarea
                  className="form-textarea"
                  rows="2"
                  placeholder="Cylindrical, woody, lenticellate, greyish-brown bark..."
                  value={stemDescription}
                  onChange={(e) => setStemDescription(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Leaves & Venation</label>
                <textarea
                  className="form-textarea"
                  rows="2"
                  placeholder="Simple, alternate, ovate-lanceolate, pinnately veined with entire or coarsely dentate margins..."
                  value={leafDescription}
                  onChange={(e) => setLeafDescription(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Inflorescence</label>
                <textarea
                  className="form-textarea"
                  rows="2"
                  placeholder="Flowers solitary, pendulous, borne in leaf axils or branch forks..."
                  value={inflorescenceDescription}
                  onChange={(e) => setInflorescenceDescription(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Calyx</label>
                <textarea
                  className="form-textarea"
                  rows="2"
                  placeholder="Synsepalous, tubular, 5-lobed at apex, persistent or circumscissile at base..."
                  value={calyxDescription}
                  onChange={(e) => setCalyxDescription(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Corolla</label>
                <textarea
                  className="form-textarea"
                  rows="2"
                  placeholder="Sympetalous, large trumpet-shaped (infundibuliform), 5 recurved teeth, fragrant..."
                  value={corollaDescription}
                  onChange={(e) => setCorollaDescription(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Androecium (Stamens)</label>
                <textarea
                  className="form-textarea"
                  rows="2"
                  placeholder="5 stamens, epipetalous, inserted near middle of corolla tube, anthers dithecous..."
                  value={androeciumDescription}
                  onChange={(e) => setAndroeciumDescription(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Gynoecium (Pistil)</label>
                <textarea
                  className="form-textarea"
                  rows="2"
                  placeholder="Bicarpellary, syncarpous, superior ovary, 2-locular with swollen axile placentae, style filiform, stigma bilobed..."
                  value={gynoeciumDescription}
                  onChange={(e) => setGynoeciumDescription(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Fruit & Seeds</label>
                <textarea
                  className="form-textarea"
                  rows="2"
                  placeholder="Smooth, indehiscent berry or woody unarmed capsule containing numerous flattened corky seeds..."
                  value={fruitDescription}
                  onChange={(e) => setFruitDescription(e.target.value)}
                />
              </div>
            </div>

            <div className="form-step-actions">
              <button
                type="button"
                className="btn-step-prev"
                onClick={() => setActiveTab('taxonomy')}
              >
                &lt; Back to Taxonomy
              </button>
              <button
                type="button"
                className="btn-step-next"
                onClick={() => setActiveTab('photos')}
              >
                Proceed to Photos &gt;
              </button>
            </div>
          </section>
        )}

        {/* ========================================================
            TAB 3: SPECIMEN PHOTOS
           ======================================================== */}
        {activeTab === 'photos' && (
          <section className="add-plant-section-card">
            <div className="section-card-header">
              <Camera size={18} className="section-icon" />
              <div>
                <h2 className="section-card-title">Specimen Organ Photos</h2>
                <p className="section-card-subtitle">
                  Select specimen photos for each organ. Photos are automatically compressed in your browser for high web performance.
                </p>
              </div>
            </div>

            {isProcessingPhotos && (
              <div className="photos-processing-badge">
                <Sparkles size={16} className="spin-icon" />
                Optimizing photos in browser canvas...
              </div>
            )}

            <div className="organ-photo-dropzones">
              {/* Organ: Habit */}
              <div className="organ-dropzone-card">
                <div className="dropzone-head">
                  <h3 className="dropzone-title">Habit Photos ({habitImages.length})</h3>
                  <label className="btn-upload-photos">
                    <Upload size={14} /> Add Photos
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handlePhotoFilesSelected('habit', e.target.files)}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
                {habitImages.length === 0 ? (
                  <div className="dropzone-empty-hint">No habit photos uploaded.</div>
                ) : (
                  <div className="photo-preview-grid">
                    {habitImages.map((src, i) => (
                      <div key={i} className="photo-thumb-wrap">
                        <img src={src} alt={`Habit ${i + 1}`} className="photo-thumb" />
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto('habit', i)}
                          className="btn-delete-thumb"
                          title="Remove photo"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Organ: Leaf */}
              <div className="organ-dropzone-card">
                <div className="dropzone-head">
                  <h3 className="dropzone-title">Leaf & Venation Photos ({leafImages.length})</h3>
                  <label className="btn-upload-photos">
                    <Upload size={14} /> Add Photos
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handlePhotoFilesSelected('leaf', e.target.files)}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
                {leafImages.length === 0 ? (
                  <div className="dropzone-empty-hint">No leaf photos uploaded.</div>
                ) : (
                  <div className="photo-preview-grid">
                    {leafImages.map((src, i) => (
                      <div key={i} className="photo-thumb-wrap">
                        <img src={src} alt={`Leaf ${i + 1}`} className="photo-thumb" />
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto('leaf', i)}
                          className="btn-delete-thumb"
                          title="Remove photo"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Organ: Flower & Dissection */}
              <div className="organ-dropzone-card">
                <div className="dropzone-head">
                  <h3 className="dropzone-title">Flower & Dissection Photos ({flowerImages.length})</h3>
                  <label className="btn-upload-photos">
                    <Upload size={14} /> Add Photos
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handlePhotoFilesSelected('flower', e.target.files)}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
                {flowerImages.length === 0 ? (
                  <div className="dropzone-empty-hint">No flower or dissection photos uploaded.</div>
                ) : (
                  <div className="photo-preview-grid">
                    {flowerImages.map((src, i) => (
                      <div key={i} className="photo-thumb-wrap">
                        <img src={src} alt={`Flower ${i + 1}`} className="photo-thumb" />
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto('flower', i)}
                          className="btn-delete-thumb"
                          title="Remove photo"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Organ: Fruit & Seed */}
              <div className="organ-dropzone-card">
                <div className="dropzone-head">
                  <h3 className="dropzone-title">Fruit & Seed Photos ({fruitImages.length})</h3>
                  <label className="btn-upload-photos">
                    <Upload size={14} /> Add Photos
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handlePhotoFilesSelected('fruit', e.target.files)}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
                {fruitImages.length === 0 ? (
                  <div className="dropzone-empty-hint">No fruit/seed photos uploaded.</div>
                ) : (
                  <div className="photo-preview-grid">
                    {fruitImages.map((src, i) => (
                      <div key={i} className="photo-thumb-wrap">
                        <img src={src} alt={`Fruit ${i + 1}`} className="photo-thumb" />
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto('fruit', i)}
                          className="btn-delete-thumb"
                          title="Remove photo"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="form-step-actions">
              <button
                type="button"
                className="btn-step-prev"
                onClick={() => setActiveTab('morphology')}
              >
                &lt; Back to Morphology
              </button>
              <button
                type="button"
                className="btn-step-next"
                onClick={() => setActiveTab('review')}
              >
                Review & Publish &gt;
              </button>
            </div>
          </section>
        )}

        {/* ========================================================
            TAB 4: REVIEW & PUBLISH
           ======================================================== */}
        {activeTab === 'review' && (
          <section className="add-plant-section-card">
            <div className="section-card-header">
              <Eye size={18} className="section-icon" />
              <div>
                <h2 className="section-card-title">Review Botanical Monograph</h2>
                <p className="section-card-subtitle">Confirm details before publishing to the live catalog.</p>
              </div>
            </div>

            <div className="review-specimen-card">
              <div className="review-title-badge">
                <span className="family-pill">{family || 'Family Unspecified'}</span>
                <span className="slug-pill">/{generateSlug(scientificName) || 'slug-preview'}</span>
              </div>
              <h2 className="review-botanical-name">
                {scientificName ? (
                  <>
                    <em>{scientificName}</em> {authorCitation}
                  </>
                ) : (
                  <span style={{ color: 'var(--text-dim)' }}>[Scientific Name Missing]</span>
                )}
              </h2>
              {commonName && (
                <div className="review-common-name">
                  <strong>Common Name:</strong> {commonName}
                </div>
              )}
              {sanskritName && sanskritName !== ' - ' && (
                <div className="review-common-name">
                  <strong>Sanskrit Name:</strong> {sanskritName}
                </div>
              )}

              <div className="review-meta-grid">
                <div>
                  <strong>Flowering:</strong> {floweringSeason || 'Not specified'}
                </div>
                <div>
                  <strong>Fruiting:</strong> {fruitingSeason || 'Not specified'}
                </div>
                <div>
                  <strong>Synonyms:</strong> {synonyms.filter(s => s.name).length} recorded
                </div>
                <div>
                  <strong>Total Photos:</strong> {totalPhotosCount} specimen images
                </div>
              </div>

              {overviewDescription && (
                <div className="review-description">
                  <strong>Overview:</strong>
                  <p>{overviewDescription}</p>
                </div>
              )}
            </div>

            <div className="publish-action-box">
              <div className="publish-action-info">
                <strong>Ready to publish?</strong>
                <p>This specimen will immediately appear in the FloraIndex catalog, search index, and taxonomy tree.</p>
              </div>

              <div className="publish-buttons-row">
                <button
                  type="button"
                  className="btn-step-prev"
                  onClick={() => setActiveTab('photos')}
                >
                  &lt; Back to Photos
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !scientificName || !family || !genus}
                  className="btn-publish-plant"
                >
                  {isSubmitting ? (
                    <>
                      <Sparkles size={16} className="spin-icon" /> Publishing Plant...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} /> Publish to Catalog
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        )}
      </form>
    </main>
  );
}
