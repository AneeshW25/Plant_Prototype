import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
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
  X,
  BookOpen,
  MapPin,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import {
  saveCustomPlant,
  fetchPlantBySlug,
  fetchPlantStorageImages,
  getOrganImagesMap,
  getImageAnnotations,
  getImageTitle,
  uploadPlantImageToSupabase
} from '../services/plantService';
import { useAuth } from '../context/AuthContext';
import AnnotationEditor from '../components/AnnotationEditor';

const ORGAN_PHOTO_CONFIG = [
  { key: 'habit', title: 'Habit Photos', empty: 'No habit photos uploaded.' },
  { key: 'stem', title: 'Stem & Bark Photos', empty: 'No stem or bark photos uploaded.' },
  { key: 'leaf', title: 'Leaf & Venation Photos', empty: 'No leaf photos uploaded.' },
  { key: 'flower', title: 'Flower & Dissection Photos', empty: 'No flower or dissection photos uploaded.' },
  { key: 'fruit', title: 'Fruit & Seed Photos', empty: 'No fruit/seed photos uploaded.' }
];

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

let nextPhotoCounter = 0;
function createPhotoItemId(organ, kind) {
  nextPhotoCounter += 1;
  return `${organ}-${kind}-${nextPhotoCounter}`;
}

export default function AddPlantPage() {
  const navigate = useNavigate();
  const { slug: editSlug } = useParams();
  const isEditMode = Boolean(editSlug);
  const { canModify } = useAuth();

  // Active form section tab
  const [activeTab, setActiveTab] = useState('taxonomy'); // 'taxonomy' | 'morphology' | 'photos' | 'review'

  // Submission & status
  const [isLoadingRecord, setIsLoadingRecord] = useState(isEditMode);
  const [existingPlant, setExistingPlant] = useState(null);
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

  // 4. Specimen Photos & Annotations by Organ
  const [organPhotos, setOrganPhotos] = useState({
    habit: [],
    stem: [],
    leaf: [],
    flower: [],
    fruit: []
  });
  const [activeAnnotationPhotoId, setActiveAnnotationPhotoId] = useState(null);
  const [deletingPhotoId, setDeletingPhotoId] = useState(null);
  const [uploadingOrgan, setUploadingOrgan] = useState(null);
  const [isSavingLabels, setIsSavingLabels] = useState(false);
  const [annotationSaveStatus, setAnnotationSaveStatus] = useState('idle');
  const [annotationSaveError, setAnnotationSaveError] = useState('');
  const [draggedPhoto, setDraggedPhoto] = useState(null);
  const [dragOverTarget, setDragOverTarget] = useState(null);
  const blobUrlsRef = useRef(new Set());
  const removedImageUrlsRef = useRef(new Set());
  const organPhotosRef = useRef(organPhotos);
  const existingPlantRef = useRef(existingPlant);
  const annotationSaveQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    organPhotosRef.current = organPhotos;
  }, [organPhotos]);

  useEffect(() => {
    existingPlantRef.current = existingPlant;
  }, [existingPlant]);

  useEffect(() => {
    const tracked = blobUrlsRef.current;
    return () => {
      tracked.forEach((url) => URL.revokeObjectURL(url));
      tracked.clear();
    };
  }, []);

  // Load existing plant record when in Modify mode (/edit-plant/:slug)
  useEffect(() => {
    let active = true;
    async function loadPlantForEdit() {
      if (!editSlug) {
        setIsLoadingRecord(false);
        return;
      }
      setIsLoadingRecord(true);
      const record = await fetchPlantBySlug(editSlug);
      if (!active) return;

      if (!record) {
        setErrorMessage(`Plant "${editSlug}" was not found.`);
        setIsLoadingRecord(false);
        return;
      }

      setExistingPlant(record);
      existingPlantRef.current = record;
      const fullName = record.name || '';
      const words = fullName.trim().split(/\s+/);
      const binomial = words.slice(0, 2).join(' ');
      const restAuthor = words.slice(2).join(' ');

      setScientificName(binomial || fullName);
      setAuthorCitation(restAuthor);
      setCommonName(record.commonName || '');
      setSanskritName(record.sanskritName || '');
      setFamily(record.classification?.family || '');
      setGenus(record.classification?.genus || '');
      setSpeciesEpithet(words[1] || '');
      setEtymology(record.etymology || '');
      setSynonyms(
        Array.isArray(record.synonyms)
          ? record.synonyms.map((s) =>
            typeof s === 'object' && s !== null
              ? { name: s.name || '', citation: s.citation || '' }
              : { name: String(s), citation: '' }
          )
          : []
      );
      setFloweringSeason(record.floweringSeason || '');
      setFruitingSeason(record.fruitingSeason || '');
      setOverviewDescription(record.description || '');

      const t = record.traits || {};
      const readOrganDesc = (keys) => {
        for (const k of keys) {
          if (t[k] && typeof t[k] === 'object') {
            if (t[k].Description) return t[k].Description;
            const firstVal = Object.values(t[k]).find((v) => v && String(v).trim());
            if (firstVal) return String(firstVal);
          }
        }
        return '';
      };

      setHabitDescription(readOrganDesc(['Habit', 'Plant Habit']));
      setStemDescription(readOrganDesc(['Stem', 'Stem & Bark']));
      setLeafDescription(readOrganDesc(['Leaf', 'Foliage & Leaf']));
      setInflorescenceDescription(readOrganDesc(['Inflorescence', 'Inflorescence & Position']));
      setCalyxDescription(readOrganDesc(['Calyx']));
      setCorollaDescription(readOrganDesc(['Corolla']));
      setAndroeciumDescription(readOrganDesc(['Androecium']));
      setGynoeciumDescription(readOrganDesc(['Gynoecium']));
      setFruitDescription(readOrganDesc(['Fruit', 'Fruit & Seed']));
      setSeedDescription(readOrganDesc(['Seed']));

      const storageImages = await fetchPlantStorageImages(record, editSlug, 2500);
      if (!active) return;

      const imgs = getOrganImagesMap(record, storageImages);
      const savedAnnotations = record.annotations || {};
      blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      blobUrlsRef.current.clear();

      const hydratedPhotos = {};
      for (const { key } of ORGAN_PHOTO_CONFIG) {
        const urls = Array.isArray(imgs[key]) ? imgs[key] : [];
        hydratedPhotos[key] = urls.map((url) => ({
          id: createPhotoItemId(key, 'existing'),
          file: null,
          organ: key,
          url,
          preview: url,
          title: getImageTitle(record, url),
          annotations: getImageAnnotations(savedAnnotations, url)
        }));
      }
      setOrganPhotos(hydratedPhotos);
      organPhotosRef.current = hydratedPhotos;
      removedImageUrlsRef.current.clear();
      setActiveAnnotationPhotoId(null);

      setIsLoadingRecord(false);
    }
    loadPlantForEdit();
    return () => {
      active = false;
    };
  }, [editSlug]);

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

  // Photo selection handler:
  // - In Modify mode: uploads immediately to Supabase Storage & persists to public.plants
  // - In Add mode: creates pending blob previews uploaded upon Publish
  const handlePhotoFilesSelected = async (organ, files) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((file) => file.type?.startsWith('image/'));
    if (imageFiles.length === 0) return;

    setErrorMessage('');
    setSuccessMessage('');

    if (!isEditMode) {
      const pendingItems = imageFiles.map((file) => {
        const preview = URL.createObjectURL(file);
        blobUrlsRef.current.add(preview);
        return {
          id: createPhotoItemId(organ, 'pending'),
          file,
          organ,
          preview,
          title: '',
          annotations: []
        };
      });

      setOrganPhotos((prev) => {
        const next = {
          ...prev,
          [organ]: [...prev[organ], ...pendingItems]
        };
        organPhotosRef.current = next;
        return next;
      });
      if (canModify) {
        setActiveAnnotationPhotoId(pendingItems[0].id);
      }
      return;
    }

    setUploadingOrgan(organ);
    try {
      await annotationSaveQueueRef.current.catch(() => {});

      const fallbackName = authorCitation
        ? `${scientificName.trim()} ${authorCitation.trim()}`
        : scientificName.trim();
      const targetPlantForFolder = existingPlantRef.current || {
        name: fallbackName,
        slug: editSlug || generateSlug(scientificName),
        classification: {
          family: family.trim(),
          genus: genus.trim(),
          species: fallbackName
        }
      };

      const uploadedItems = [];
      for (let i = 0; i < imageFiles.length; i += 1) {
        const file = imageFiles[i];
        const uploadedUrl = await uploadPlantImageToSupabase(
          file,
          targetPlantForFolder,
          organ,
          file.name || `${editSlug || 'plant'}-${organ}-${Date.now()}-${i + 1}`
        );
        if (uploadedUrl && !uploadedUrl.startsWith('blob:')) {
          uploadedItems.push({
            id: createPhotoItemId(organ, 'existing'),
            file: null,
            organ,
            url: uploadedUrl,
            preview: uploadedUrl,
            title: '',
            annotations: []
          });
        }
      }

      if (uploadedItems.length === 0) {
        throw new Error('No photos could be uploaded to Supabase Storage.');
      }

      const latestPhotos = organPhotosRef.current;
      const nextOrganPhotos = {
        ...latestPhotos,
        [organ]: [...(latestPhotos[organ] || []), ...uploadedItems]
      };

      const { plantRecord } = buildPersistedPlantPayload(nextOrganPhotos);
      const updatedPlant = await saveCustomPlant(plantRecord);

      existingPlantRef.current = updatedPlant;
      setExistingPlant(updatedPlant);
      organPhotosRef.current = nextOrganPhotos;
      setOrganPhotos(nextOrganPhotos);

      if (canModify) {
        setActiveAnnotationPhotoId(uploadedItems[0].id);
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Failed to upload photo(s) to Supabase Storage.');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } finally {
      setUploadingOrgan(null);
    }
  };

  const buildPersistedPlantPayload = (photosSnapshot) => {
    const nextOrganFolderImages = {};
    const nextAnnotations = {};
    const nextImageTitles = {};
    for (const { key } of ORGAN_PHOTO_CONFIG) {
      const persistedItems = (photosSnapshot[key] || []).filter(
        (item) => item.url && /^https?:\/\//i.test(item.url)
      );
      nextOrganFolderImages[key] = persistedItems.map((item) => item.url);
      for (const item of persistedItems) {
        if (Array.isArray(item.annotations) && item.annotations.length > 0) {
          nextAnnotations[item.url] = item.annotations;
        }
        if (typeof item.title === 'string' && item.title.trim()) {
          nextImageTitles[item.url] = item.title.trim();
        }
      }
    }

    const fallbackSlug = existingPlantRef.current?.slug || editSlug || generateSlug(scientificName);
    const fallbackName = authorCitation
      ? `${scientificName.trim()} ${authorCitation.trim()}`
      : scientificName.trim();
    const basePlant = existingPlantRef.current || {
      id: fallbackSlug,
      slug: fallbackSlug,
      name: fallbackName,
      commonName: commonName.trim(),
      sanskritName: sanskritName.trim() || ' - ',
      classification: {
        family: family.trim(),
        genus: genus.trim(),
        species: fallbackName
      }
    };

    return {
      plantRecord: {
        ...basePlant,
        organFolderImages: nextOrganFolderImages,
        images: nextOrganFolderImages,
        habit_images: nextOrganFolderImages.habit,
        stem_images: nextOrganFolderImages.stem,
        leaf_images: nextOrganFolderImages.leaf,
        flower_images: nextOrganFolderImages.flower,
        fruit_images: nextOrganFolderImages.fruit,
        annotations: nextAnnotations,
        imageTitles: nextImageTitles,
        updatedAt: new Date().toISOString()
      },
      nextOrganFolderImages
    };
  };

  const handleRemovePhoto = async (organ, itemId) => {
    const target = organPhotosRef.current[organ]?.find((item) => item.id === itemId);
    if (!target || deletingPhotoId) return;

    // Local pending preview (not yet uploaded) -> remove from UI immediately
    if (!target.url || !/^https?:\/\//i.test(target.url)) {
      if (target.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(target.preview);
        blobUrlsRef.current.delete(target.preview);
      }
      setOrganPhotos((prev) => {
        const next = {
          ...prev,
          [organ]: prev[organ].filter((item) => item.id !== itemId)
        };
        organPhotosRef.current = next;
        return next;
      });
      if (activeAnnotationPhotoId === itemId) {
        setActiveAnnotationPhotoId(null);
      }
      return;
    }

    // Existing saved photo -> delete immediately from Supabase Storage, public.plants DB, and UI
    setErrorMessage('');
    setSuccessMessage('');
    setDeletingPhotoId(itemId);

    try {
      await annotationSaveQueueRef.current.catch(() => {});

      const latestPhotos = organPhotosRef.current;
      const nextOrganPhotos = {
        ...latestPhotos,
        [organ]: latestPhotos[organ].filter((item) => item.id !== itemId)
      };

      const { plantRecord, nextOrganFolderImages } = buildPersistedPlantPayload(nextOrganPhotos);
      const keptUrlSet = new Set(Object.values(nextOrganFolderImages).flat());
      const removedImageUrls = keptUrlSet.has(target.url) ? [] : [target.url];

      const updatedPlant = await saveCustomPlant(plantRecord, { removedImageUrls });

      existingPlantRef.current = updatedPlant;
      setExistingPlant(updatedPlant);
      organPhotosRef.current = nextOrganPhotos;
      setOrganPhotos(nextOrganPhotos);
      removedImageUrlsRef.current.delete(target.url);
      if (activeAnnotationPhotoId === itemId) {
        setActiveAnnotationPhotoId(null);
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Failed to delete photo from database and storage.');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } finally {
      setDeletingPhotoId(null);
    }
  };

  const queuePlantPhotoSync = (errorFallbackMessage) => {
    setErrorMessage('');
    setAnnotationSaveError('');
    setAnnotationSaveStatus('saving');
    setIsSavingLabels(true);
    annotationSaveQueueRef.current = annotationSaveQueueRef.current
      .catch(() => {})
      .then(async () => {
        const { plantRecord } = buildPersistedPlantPayload(organPhotosRef.current);
        const updatedPlant = await saveCustomPlant(plantRecord);
        existingPlantRef.current = updatedPlant;
        setExistingPlant(updatedPlant);
        setAnnotationSaveStatus('saved');
      })
      .catch((err) => {
        const msg = err?.message || errorFallbackMessage;
        setAnnotationSaveStatus('error');
        setAnnotationSaveError(msg);
        setErrorMessage(msg);
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      })
      .finally(() => {
        setIsSavingLabels(false);
      });
  };

  const handleCloseAnnotationEditor = async () => {
    await annotationSaveQueueRef.current.catch(() => {});
    setActiveAnnotationPhotoId(null);
    setAnnotationSaveStatus('idle');
    setAnnotationSaveError('');
  };

  const handleSwapPhotos = (organ, fromIndex, toIndex) => {
    const currentPhotos = organPhotosRef.current;
    const list = currentPhotos[organ] || [];
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= list.length ||
      toIndex >= list.length
    ) {
      return;
    }

    const nextList = [...list];
    const temp = nextList[fromIndex];
    nextList[fromIndex] = nextList[toIndex];
    nextList[toIndex] = temp;

    const nextOrganPhotos = {
      ...currentPhotos,
      [organ]: nextList
    };
    organPhotosRef.current = nextOrganPhotos;
    setOrganPhotos(nextOrganPhotos);

    if (isEditMode && nextList.some((item) => item.url && /^https?:\/\//i.test(item.url))) {
      queuePlantPhotoSync('Failed to save swapped photo order to database.');
    }
  };

  const handlePhotoAnnotationsChange = (organ, itemId, nextPins) => {
    if (!canModify) return;

    const currentPhotos = organPhotosRef.current;
    const targetItem = currentPhotos[organ]?.find((item) => item.id === itemId);
    const nextOrganPhotos = {
      ...currentPhotos,
      [organ]: (currentPhotos[organ] || []).map((item) =>
        item.id === itemId ? { ...item, annotations: nextPins } : item
      )
    };
    organPhotosRef.current = nextOrganPhotos;
    setOrganPhotos(nextOrganPhotos);

    // Persist labels on saved photos immediately so they are saved in DB for all roles
    if (targetItem?.url && /^https?:\/\//i.test(targetItem.url)) {
      queuePlantPhotoSync('Failed to save label annotations to database.');
    }
  };

  const handlePhotoTitleChange = (organ, itemId, nextTitle) => {
    if (!canModify) return;
    const currentPhotos = organPhotosRef.current;
    const nextOrganPhotos = {
      ...currentPhotos,
      [organ]: (currentPhotos[organ] || []).map((item) =>
        item.id === itemId ? { ...item, title: nextTitle } : item
      )
    };
    organPhotosRef.current = nextOrganPhotos;
    setOrganPhotos(nextOrganPhotos);
  };

  const handlePhotoTitleCommit = (organ, itemId) => {
    if (!canModify || !isEditMode) return;
    const targetItem = organPhotosRef.current[organ]?.find((item) => item.id === itemId);
    if (!targetItem?.url || !/^https?:\/\//i.test(targetItem.url)) return;

    const currentTrimmed = (targetItem.title || '').trim();
    const savedTrimmed = getImageTitle(existingPlantRef.current, targetItem.url);
    if (currentTrimmed === savedTrimmed) return;

    queuePlantPhotoSync('Failed to save image title to database.');
  };

  const handleOpenAnnotationEditor = (itemId) => {
    setAnnotationSaveStatus('idle');
    setAnnotationSaveError('');
    setActiveAnnotationPhotoId((prev) => (prev === itemId ? null : itemId));
  };

  const selectedAnnotationPhoto = (() => {
    if (!canModify || !activeAnnotationPhotoId) return null;
    for (const { key, title } of ORGAN_PHOTO_CONFIG) {
      const match = organPhotos[key].find((item) => item.id === activeAnnotationPhotoId);
      if (match) {
        return { ...match, organTitle: title };
      }
    }
    return null;
  })();

  // Final Form Submission
  const handleSubmit = async (e) => {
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
      await annotationSaveQueueRef.current.catch(() => {});
      const fullName = authorCitation
        ? `${scientificName.trim()} ${authorCitation.trim()}`
        : scientificName.trim();

      const slug = existingPlant?.slug || generateSlug(scientificName);

      // Build traits structure, preserving existing trait sections when modifying
      const traits = existingPlant?.traits ? { ...existingPlant.traits } : {};
      const mergeOrganTrait = (primaryKey, altKey, val) => {
        if (!val) return;
        const targetKey = traits[altKey] ? altKey : primaryKey;
        traits[targetKey] = { ...(traits[targetKey] || {}), Description: val };
      };
      mergeOrganTrait('Habit', 'Plant Habit', habitDescription);
      mergeOrganTrait('Stem', 'Stem & Bark', stemDescription);
      mergeOrganTrait('Leaf', 'Foliage & Leaf', leafDescription);
      mergeOrganTrait('Inflorescence', 'Inflorescence & Position', inflorescenceDescription);
      if (calyxDescription) traits.Calyx = { ...(traits.Calyx || {}), Description: calyxDescription };
      if (corollaDescription) traits.Corolla = { ...(traits.Corolla || {}), Description: corollaDescription };
      if (androeciumDescription) traits.Androecium = { ...(traits.Androecium || {}), Description: androeciumDescription };
      if (gynoeciumDescription) traits.Gynoecium = { ...(traits.Gynoecium || {}), Description: gynoeciumDescription };
      mergeOrganTrait('Fruit', 'Fruit & Seed', fruitDescription);
      if (seedDescription) traits.Seed = { ...(traits.Seed || {}), Description: seedDescription };

      // Upload pending raw files to Supabase Storage and resolve final URLs + annotations + titles.
      // Never store blob: URLs and only attach annotations/titles for uploads that succeed.
      const nextAnnotations = {};
      const nextImageTitles = {};
      let failedUploads = 0;

      const uploadOrganBatch = async (organ, items) => {
        if (!items.length) return [];
        const stamp = Date.now();
        const results = await Promise.all(
          items.map(async (item, idx) => {
            let finalUrl = null;

            if (item.url && !item.file && /^https?:\/\//i.test(item.url)) {
              finalUrl = item.url;
            } else if (item.file) {
              const targetPlantForFolder = existingPlantRef.current || {
                name: fullName,
                slug,
                classification: {
                  family: family.trim(),
                  genus: genus.trim(),
                  species: fullName
                }
              };
              const uploadedUrl = await uploadPlantImageToSupabase(
                item.file,
                targetPlantForFolder,
                organ,
                item.file.name || `${slug}-${organ}-${stamp}-${idx + 1}`
              );
              if (uploadedUrl && !uploadedUrl.startsWith('blob:')) {
                finalUrl = uploadedUrl;
                if (item.preview?.startsWith('blob:')) {
                  URL.revokeObjectURL(item.preview);
                  blobUrlsRef.current.delete(item.preview);
                }
              } else {
                failedUploads += 1;
              }
            } else if (item.url && !item.url.startsWith('blob:')) {
              finalUrl = item.url;
            }

            if (finalUrl && !finalUrl.startsWith('blob:')) {
              if (canModify && Array.isArray(item.annotations) && item.annotations.length > 0) {
                nextAnnotations[finalUrl] = item.annotations;
              }
              if (typeof item.title === 'string' && item.title.trim()) {
                nextImageTitles[finalUrl] = item.title.trim();
              }
              return finalUrl;
            }
            return null;
          })
        );
        return results.filter(Boolean);
      };

      const [uploadedHabit, uploadedStem, uploadedLeaf, uploadedFlower, uploadedFruit] = await Promise.all([
        uploadOrganBatch('habit', organPhotos.habit),
        uploadOrganBatch('stem', organPhotos.stem),
        uploadOrganBatch('leaf', organPhotos.leaf),
        uploadOrganBatch('flower', organPhotos.flower),
        uploadOrganBatch('fruit', organPhotos.fruit)
      ]);

      if (failedUploads > 0) {
        throw new Error(
          `${failedUploads} photo(s) failed to upload to Supabase Storage. Ensure you are signed in with a real admin account and retry.`
        );
      }

      const organFolderImages = {
        habit: uploadedHabit,
        stem: uploadedStem,
        leaf: uploadedLeaf,
        flower: uploadedFlower,
        fruit: uploadedFruit
      };

      // Build complete plant object (overwrite flat *_images so deleted photos cannot linger)
      const plantRecord = {
        ...(existingPlant || {}),
        id: existingPlant?.id || slug,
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
        organFolderImages,
        images: organFolderImages,
        habit_images: uploadedHabit,
        stem_images: uploadedStem,
        leaf_images: uploadedLeaf,
        flower_images: uploadedFlower,
        fruit_images: uploadedFruit,
        annotations: nextAnnotations,
        imageTitles: nextImageTitles,
        createdAt: existingPlant?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const keptUrlSet = new Set(Object.values(organFolderImages).flat().filter(Boolean));
      const removedImageUrls = Array.from(removedImageUrlsRef.current).filter(
        (url) => url && !keptUrlSet.has(url)
      );

      await saveCustomPlant(plantRecord, { removedImageUrls });
      removedImageUrlsRef.current.clear();
      setSuccessMessage(
        isEditMode
          ? `"${fullName}" has been updated!`
          : `"${fullName}" has been published to the catalog!`
      );

      setTimeout(() => {
        navigate(`/plant/${slug}`);
      }, 1200);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to save plant record.');
      setIsSubmitting(false);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const totalPhotosCount =
    organPhotos.habit.length +
    organPhotos.stem.length +
    organPhotos.leaf.length +
    organPhotos.flower.length +
    organPhotos.fruit.length;

  if (isLoadingRecord) {
    return (
      <main className="page-container add-plant-page">
        <div style={{ padding: '4rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading plant monograph for editing...
        </div>
      </main>
    );
  }

  return (
    <main className="page-container add-plant-page">
      {/* Top Breadcrumb & Header */}
      <div className="add-plant-header-wrap">
        <Link to={isEditMode ? `/plant/${encodeURIComponent(editSlug)}` : '/'} className="back-nav">
          <ArrowLeft size={16} /> {isEditMode ? 'Back to Plant Profile' : 'Back to Catalog'}
        </Link>
        <div className="add-plant-title-row">
          <div className="add-plant-title-icon">
            <Sparkles size={22} />
          </div>
          <div>
            <div className="add-plant-badge">
              {isEditMode ? 'Admin Modify Access' : 'Admin Specimen Pipeline'}
            </div>
            <h1 className="add-plant-page-title">
              {isEditMode ? 'Modify Botanical Monograph' : 'Add New Botanical Monograph'}
            </h1>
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
                  placeholder="e.g. Cassia fistula"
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
                  placeholder="e.g. Fabaceae Lindl."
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
                  placeholder="e.g. Cassia L."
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
                  placeholder="e.g. fistula"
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
                  placeholder="e.g. Golden Shower, Bahava"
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
                  placeholder="e.g. Aragwadhah or - if none"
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
                placeholder="The genus Cassia is derived from..."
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
              {isEditMode && (
                <button
                  type="submit"
                  disabled={isSubmitting || isSavingLabels || !scientificName || !family || !genus}
                  className="btn-publish-plant"
                >
                  <CheckCircle2 size={16} /> {isSubmitting ? 'Saving Changes...' : 'Save Changes'}
                </button>
              )}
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
              {isEditMode && (
                <button
                  type="submit"
                  disabled={isSubmitting || isSavingLabels || !scientificName || !family || !genus}
                  className="btn-publish-plant"
                >
                  <CheckCircle2 size={16} /> {isSubmitting ? 'Saving Changes...' : 'Save Changes'}
                </button>
              )}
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
                  {canModify
                    ? 'Upload high-resolution specimen photos for each organ, drag or use arrows to swap photo positions, and select any photo to place morphological annotations.'
                    : 'Select specimen photos for each organ.'}
                </p>
              </div>
            </div>

            <div className="organ-photo-dropzones">
              {ORGAN_PHOTO_CONFIG.map(({ key, title, empty }) => {
                const list = organPhotos[key];
                return (
                  <div key={key} className="organ-dropzone-card">
                    <div className="dropzone-head">
                      <h3 className="dropzone-title">{title} ({list.length})</h3>
                      <label className={`btn-upload-photos ${uploadingOrgan === key ? 'is-uploading' : ''}`}>
                        {uploadingOrgan === key ? (
                          <>
                            <Sparkles size={14} className="spin-icon" /> Uploading...
                          </>
                        ) : (
                          <>
                            <Upload size={14} /> Add Photos
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={uploadingOrgan !== null}
                          onChange={(e) => {
                            handlePhotoFilesSelected(key, e.target.files);
                            e.target.value = '';
                          }}
                          style={{ display: 'none' }}
                        />
                      </label>
                    </div>
                    {list.length === 0 ? (
                      <div className="dropzone-empty-hint">{empty}</div>
                    ) : (
                      <div className="photo-preview-grid">
                        {list.map((item, i) => {
                          const isSelectedForAnnotation =
                            canModify && activeAnnotationPhotoId === item.id;
                          const pinCount = item.annotations?.length || 0;
                          const canReorder =
                            list.length > 1 && uploadingOrgan === null && deletingPhotoId === null;
                          const isDraggingThis =
                            draggedPhoto?.organ === key && draggedPhoto.index === i;
                          const isDragOverThis =
                            dragOverTarget?.organ === key &&
                            dragOverTarget.index === i &&
                            draggedPhoto?.index !== i;
                          return (
                            <div key={item.id} className="photo-preview-item">
                              <div
                                draggable={canReorder}
                                onDragStart={(e) => {
                                  if (!canReorder) return;
                                  e.dataTransfer.effectAllowed = 'move';
                                  e.dataTransfer.setData('text/plain', String(i));
                                  setDraggedPhoto({ organ: key, index: i });
                                }}
                                onDragOver={(e) => {
                                  if (!draggedPhoto || draggedPhoto.organ !== key || draggedPhoto.index === i) {
                                    return;
                                  }
                                  e.preventDefault();
                                  e.dataTransfer.dropEffect = 'move';
                                  if (dragOverTarget?.organ !== key || dragOverTarget?.index !== i) {
                                    setDragOverTarget({ organ: key, index: i });
                                  }
                                }}
                                onDragLeave={() => {
                                  if (dragOverTarget?.organ === key && dragOverTarget?.index === i) {
                                    setDragOverTarget(null);
                                  }
                                }}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  if (draggedPhoto && draggedPhoto.organ === key && draggedPhoto.index !== i) {
                                    handleSwapPhotos(key, draggedPhoto.index, i);
                                  }
                                  setDraggedPhoto(null);
                                  setDragOverTarget(null);
                                }}
                                onDragEnd={() => {
                                  setDraggedPhoto(null);
                                  setDragOverTarget(null);
                                }}
                                className={`photo-thumb-wrap ${
                                  isSelectedForAnnotation ? 'is-annotating' : ''
                                } ${canReorder ? 'is-draggable' : ''} ${
                                  isDraggingThis ? 'is-dragging' : ''
                                } ${isDragOverThis ? 'is-drag-over' : ''}`}
                                title={canReorder ? 'Drag onto another photo or use arrows to swap position' : undefined}
                              >
                                <img
                                  src={item.preview}
                                  alt={item.title || `${title} ${i + 1}`}
                                  draggable={false}
                                  className="photo-thumb"
                                />
                                {list.length > 1 && (
                                  <div className="photo-order-controls">
                                    <span className="photo-order-badge">#{i + 1}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleSwapPhotos(key, i, i - 1)}
                                      disabled={i === 0 || !canReorder}
                                      className="btn-swap-thumb"
                                      title="Swap with previous photo"
                                      aria-label={`Move ${title} photo ${i + 1} left`}
                                    >
                                      <ChevronLeft size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSwapPhotos(key, i, i + 1)}
                                      disabled={i === list.length - 1 || !canReorder}
                                      className="btn-swap-thumb"
                                      title="Swap with next photo"
                                      aria-label={`Move ${title} photo ${i + 1} right`}
                                    >
                                      <ChevronRight size={13} />
                                    </button>
                                  </div>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleRemovePhoto(key, item.id)}
                                  disabled={deletingPhotoId === item.id}
                                  className="btn-delete-thumb"
                                  title={deletingPhotoId === item.id ? 'Deleting photo...' : 'Delete photo from monograph & storage'}
                                >
                                  {deletingPhotoId === item.id ? (
                                    <Sparkles size={13} className="spin-icon" />
                                  ) : (
                                    <X size={14} />
                                  )}
                                </button>
                                {canModify && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenAnnotationEditor(item.id)}
                                    className={`btn-annotate-thumb ${
                                      isSelectedForAnnotation ? 'is-active' : ''
                                    }`}
                                    title="Annotate morphological features on this photo"
                                  >
                                    <MapPin size={13} />
                                    <span>
                                      {pinCount > 0 ? `${pinCount} pin${pinCount > 1 ? 's' : ''}` : 'Annotate'}
                                    </span>
                                  </button>
                                )}
                              </div>
                              {canModify && (
                                <input
                                  type="text"
                                  className="photo-title-input"
                                  placeholder={`Title for ${title.replace(/\s*Photos$/i, '')} #${i + 1}...`}
                                  value={item.title || ''}
                                  onChange={(e) => handlePhotoTitleChange(key, item.id, e.target.value)}
                                  onBlur={() => handlePhotoTitleCommit(key, item.id)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      e.currentTarget.blur();
                                    }
                                  }}
                                  aria-label={`Title for ${title} ${i + 1}`}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {canModify && selectedAnnotationPhoto && (
              <AnnotationEditor
                key={selectedAnnotationPhoto.id}
                imageUrl={selectedAnnotationPhoto.preview}
                initial={selectedAnnotationPhoto.annotations}
                organLabel={selectedAnnotationPhoto.organTitle}
                imageTitle={selectedAnnotationPhoto.title || ''}
                onTitleChange={(nextTitle) =>
                  handlePhotoTitleChange(
                    selectedAnnotationPhoto.organ,
                    selectedAnnotationPhoto.id,
                    nextTitle
                  )
                }
                onTitleCommit={() =>
                  handlePhotoTitleCommit(
                    selectedAnnotationPhoto.organ,
                    selectedAnnotationPhoto.id
                  )
                }
                saveStatus={annotationSaveStatus}
                saveError={annotationSaveError}
                onChange={(nextPins) =>
                  handlePhotoAnnotationsChange(
                    selectedAnnotationPhoto.organ,
                    selectedAnnotationPhoto.id,
                    nextPins
                  )
                }
                onClose={handleCloseAnnotationEditor}
              />
            )}

            <div className="form-step-actions">
              <button
                type="button"
                className="btn-step-prev"
                onClick={() => setActiveTab('morphology')}
              >
                &lt; Back to Morphology
              </button>
              {isEditMode && (
                <button
                  type="submit"
                  disabled={isSubmitting || isSavingLabels || !scientificName || !family || !genus}
                  className="btn-publish-plant"
                >
                  <CheckCircle2 size={16} /> {isSubmitting ? 'Saving Changes...' : isSavingLabels ? 'Saving Labels...' : 'Save Changes'}
                </button>
              )}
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
                      <Sparkles size={16} className="spin-icon" /> {isEditMode ? 'Saving Changes...' : 'Publishing Plant...'}
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} /> {isEditMode ? 'Save Changes' : 'Publish to Catalog'}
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
