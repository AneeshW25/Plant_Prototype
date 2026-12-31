import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookMarked,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit2,
  PlusCircle,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  BOTANICAL_GLOSSARY,
  getAllGlossaryEntries,
  getGlossaryStats
} from '../utils/botanicalGlossary';
import {
  deleteCustomGlossaryTerm,
  fetchAndSyncCustomGlossaryTerms,
  saveCustomGlossaryTerm
} from '../services/glossaryService';

const ALPHABET = ['ALL', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '#'];
const PAGE_SIZE = 60;

function getFirstLetterBucket(term) {
  const ch = String(term || '').trim().charAt(0).toUpperCase();
  if (ch >= 'A' && ch <= 'Z') return ch;
  return '#';
}

function resizeImageToDataUrl(file, maxDimension = 900) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const largest = Math.max(img.width, img.height);
        if (!largest || largest <= maxDimension) {
          resolve(result);
          return;
        }
        const scale = maxDimension / largest;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, 0.85));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export default function GlossaryPage() {
  const { canModify } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') ?? searchParams.get('term') ?? '';

  const [glossaryEntries, setGlossaryEntries] = useState(() => getAllGlossaryEntries());
  const [activeLetter, setActiveLetter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [previewEntry, setPreviewEntry] = useState(null);

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [formTerm, setFormTerm] = useState('');
  const [formDefinition, setFormDefinition] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [statusNotice, setStatusNotice] = useState(null);

  const searchInputRef = useRef(null);
  const gridTopRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const refreshEntries = () => {
      setGlossaryEntries(getAllGlossaryEntries());
    };
    window.addEventListener('flora:glossary-updated', refreshEntries);
    fetchAndSyncCustomGlossaryTerms().then(refreshEntries);
    return () => {
      window.removeEventListener('flora:glossary-updated', refreshEntries);
    };
  }, []);

  const glossaryStats = useMemo(
    () => getGlossaryStats(glossaryEntries),
    [glossaryEntries]
  );

  // Keyboard shortcuts: '/' to focus search, 'Escape' to close preview/editor modals
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        if (isEditorOpen && !isSaving) {
          setIsEditorOpen(false);
          return;
        }
        if (previewEntry) {
          setPreviewEntry(null);
          return;
        }
      }
      if (
        e.key === '/' &&
        !isEditorOpen &&
        !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewEntry, isEditorOpen, isSaving]);

  const openAddModal = () => {
    setEditingEntry(null);
    setFormTerm('');
    setFormDefinition('');
    setFormImageUrl('');
    setFormError('');
    setIsEditorOpen(true);
  };

  const openEditModal = (entry) => {
    setEditingEntry(entry);
    setFormTerm(entry.term || '');
    setFormDefinition(entry.definition || '');
    setFormImageUrl(entry.images?.[0] || '');
    setFormError('');
    setIsEditorOpen(true);
  };

  const closeEditorModal = () => {
    if (isSaving) return;
    setIsEditorOpen(false);
    setEditingEntry(null);
    setFormError('');
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setFormImageUrl(dataUrl);
      setFormError('');
    } catch (err) {
      setFormError(err?.message || 'Could not load image file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveTerm = async (e) => {
    e.preventDefault();
    if (!canModify) return;

    const cleanTerm = formTerm.trim();
    const cleanDefinition = formDefinition.trim();
    if (!cleanTerm) {
      setFormError('Please enter a botanical term.');
      return;
    }
    if (!cleanDefinition) {
      setFormError('Please enter a definition.');
      return;
    }

    setIsSaving(true);
    setFormError('');
    try {
      const images = formImageUrl.trim() ? [formImageUrl.trim()] : [];
      const { entry } = await saveCustomGlossaryTerm({
        id: editingEntry?.id,
        created_at: editingEntry?.created_at,
        term: cleanTerm,
        definition: cleanDefinition,
        images
      });
      setGlossaryEntries(getAllGlossaryEntries());
      setIsEditorOpen(false);
      setEditingEntry(null);
      setStatusNotice({
        text: editingEntry
          ? `Updated glossary term "${entry.term}".`
          : `Added "${entry.term}" to the glossary.`,
        term: entry.term
      });
    } catch (err) {
      setFormError(err?.message || 'Unable to save glossary term.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTerm = async (entry) => {
    if (!canModify || !entry?.id) return;
    const confirmed = window.confirm(`Remove custom glossary term "${entry.term}"?`);
    if (!confirmed) return;

    try {
      await deleteCustomGlossaryTerm(entry.id);
      setGlossaryEntries(getAllGlossaryEntries());
      setStatusNotice({ text: `Removed "${entry.term}" from the glossary.`, term: null });
    } catch (err) {
      setStatusNotice({
        text: err?.message || `Failed to remove "${entry.term}".`,
        term: null
      });
    }
  };

  const jumpToTerm = (term) => {
    if (!term) return;
    const next = new URLSearchParams(searchParams);
    next.set('q', term);
    next.delete('term');
    setSearchParams(next, { replace: true });
    setActiveLetter('ALL');
    setCurrentPage(1);
    setStatusNotice(null);
  };

  // Precompute letter counts
  const letterCounts = useMemo(() => {
    const counts = { ALL: 0, '#': 0 };
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') counts[ch] = 0;

    for (const entry of glossaryEntries) {
      counts.ALL += 1;
      const bucket = getFirstLetterBucket(entry.term);
      counts[bucket] = (counts[bucket] || 0) + 1;
    }
    return counts;
  }, [glossaryEntries]);

  // Filtered and relevance-ranked glossary entries
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    let list = glossaryEntries;
    if (activeLetter !== 'ALL') {
      list = list.filter((e) => getFirstLetterBucket(e.term) === activeLetter);
    }

    if (!q) return list;

    const exact = [];
    const prefix = [];
    const termContains = [];
    const defContains = [];

    for (const entry of list) {
      const termLower = entry.term.toLowerCase();
      const defLower = entry.definition.toLowerCase();

      if (termLower === q) {
        exact.push(entry);
      } else if (termLower.startsWith(q)) {
        prefix.push(entry);
      } else if (termLower.includes(q)) {
        termContains.push(entry);
      } else if (defLower.includes(q)) {
        defContains.push(entry);
      }
    }

    return [...exact, ...prefix, ...termContains, ...defContains];
  }, [glossaryEntries, searchQuery, activeLetter]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const pageEntries = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredEntries.slice(start, start + PAGE_SIZE);
  }, [filteredEntries, safePage]);

  const handleSearchChange = (value) => {
    setCurrentPage(1);
    if (value) {
      setSearchParams({ q: value }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const handleLetterSelect = (letter) => {
    setActiveLetter(letter);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setActiveLetter('ALL');
    setCurrentPage(1);
    setSearchParams({}, { replace: true });
  };

  const goToPage = (page) => {
    const next = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(next);
    gridTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' || activeLetter !== 'ALL';

  return (
    <main className="glossary-page-shell">
      {/* Hero Banner */}
      <section className="glossary-hero">
        <div className="glossary-hero-inner">
          <div className="glossary-hero-badge">
            <BookMarked size={15} />
            <span>The Kew Plant Glossary • Compiled by Henk Beentje</span>
          </div>

          <h1 className="glossary-hero-title">
            Botanical Terms &amp; Meanings
          </h1>
          <p className="glossary-hero-subtitle">
            Comprehensive taxonomic reference covering plant morphology, anatomy,
            nomenclature, and reproductive structures with botanical line drawings.
          </p>

          <div className="glossary-stats-row">
            <div className="glossary-stat-pill">
              <strong>{glossaryStats.totalTerms.toLocaleString()}</strong>
              <span>Botanical Terms</span>
            </div>
            <div className="glossary-stat-pill">
              <strong>{glossaryStats.totalIllustrations.toLocaleString()}</strong>
              <span>Line Drawings</span>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="glossary-controls-section" ref={gridTopRef}>
        <div className="glossary-controls-bar">
          <div className="glossary-search-box">
            <Search size={14} className="glossary-search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              className="glossary-search-input"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search terms or definitions..."
              aria-label="Search Kew Plant Glossary"
            />
            {searchQuery && (
              <button
                type="button"
                className="glossary-search-clear"
                onClick={() => handleSearchChange('')}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {canModify && (
            <button
              type="button"
              className="glossary-add-btn"
              onClick={openAddModal}
            >
              <PlusCircle size={15} />
              <span>Add Term</span>
            </button>
          )}
        </div>

        {statusNotice && (
          <div className="glossary-status-banner" role="status">
            <div className="glossary-status-text">
              <Check size={14} />
              <span>{statusNotice.text}</span>
            </div>
            <div className="glossary-status-actions">
              {statusNotice.term && (
                <button
                  type="button"
                  className="glossary-status-jump"
                  onClick={() => jumpToTerm(statusNotice.term)}
                >
                  View term
                </button>
              )}
              <button
                type="button"
                className="glossary-status-close"
                onClick={() => setStatusNotice(null)}
                aria-label="Dismiss notification"
              >
                <X size={13} />
              </button>
            </div>
          </div>
        )}

        {/* A–Z Alphabet Bar */}
        <div className="glossary-alphabet-bar" role="navigation" aria-label="Filter by starting letter">
          {ALPHABET.map((letter) => {
            const count = letterCounts[letter] || 0;
            return (
              <button
                key={letter}
                type="button"
                className={`glossary-alpha-btn ${activeLetter === letter ? 'active' : ''}`}
                disabled={count === 0}
                onClick={() => handleLetterSelect(letter)}
                title={`${letter === 'ALL' ? 'All letters' : `Letter ${letter}`}: ${count} terms`}
              >
                {letter === 'ALL' ? 'All' : letter}
              </button>
            );
          })}
        </div>

        {/* Results Meta & Top Pagination */}
        <div className="glossary-results-meta">
          <div className="glossary-results-count">
            Showing{' '}
            <strong>
              {filteredEntries.length === 0
                ? 0
                : (safePage - 1) * PAGE_SIZE + 1}
              –{Math.min(safePage * PAGE_SIZE, filteredEntries.length)}
            </strong>{' '}
            of <strong>{filteredEntries.length.toLocaleString()}</strong> matching terms
            {hasActiveFilters && (
              <button
                type="button"
                className="glossary-reset-link"
                onClick={handleResetFilters}
              >
                <RotateCcw size={13} />
                <span>Reset filters</span>
              </button>
            )}
          </div>

          {totalPages > 1 && (
            <div className="glossary-pagination-compact">
              <button
                type="button"
                className="glossary-page-btn"
                disabled={safePage <= 1}
                onClick={() => goToPage(safePage - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="glossary-page-indicator">
                Page <strong>{safePage}</strong> of {totalPages}
              </span>
              <button
                type="button"
                className="glossary-page-btn"
                disabled={safePage >= totalPages}
                onClick={() => goToPage(safePage + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Glossary Entries Grid */}
      <section className="glossary-entries-section">
        {pageEntries.length === 0 ? (
          <div className="glossary-empty-state">
            <BookMarked size={36} className="glossary-empty-icon" />
            <h3>No glossary terms match your filters</h3>
            <p>
              Try a shorter botanical root (e.g. <code>pinnat</code> or{' '}
              <code>calyx</code>) or clear the search/letter filter.
            </p>
            <button
              type="button"
              className="glossary-empty-reset-btn"
              onClick={handleResetFilters}
            >
              <RotateCcw size={15} />
              <span>Show All {KEW_GLOSSARY_STATS.totalTerms.toLocaleString()} Terms</span>
            </button>
          </div>
        ) : (
          <div className="glossary-entries-grid">
            {pageEntries.map((entry) => {
              const hasImages = entry.images && entry.images.length > 0;
              const plainSummary =
                BOTANICAL_GLOSSARY[entry.term.toLowerCase().trim()] || null;

              return (
                <article
                  key={entry.id}
                  className={`glossary-entry-card ${hasImages ? 'has-illustration' : ''}`}
                >
                  <div className="glossary-entry-content">
                    <div className="glossary-entry-header">
                      <div className="glossary-entry-title-group">
                        <h2 className="glossary-entry-term">{entry.term}</h2>
                        {entry.isCustom && (
                          <span className="glossary-custom-badge">Custom</span>
                        )}
                      </div>
                      {canModify && entry.isCustom && (
                        <div className="glossary-entry-actions">
                          <button
                            type="button"
                            className="glossary-entry-action-btn"
                            onClick={() => openEditModal(entry)}
                            title={`Edit ${entry.term}`}
                            aria-label={`Edit ${entry.term}`}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            className="glossary-entry-action-btn danger"
                            onClick={() => handleDeleteTerm(entry)}
                            title={`Delete ${entry.term}`}
                            aria-label={`Delete ${entry.term}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="glossary-entry-definition">{entry.definition}</p>

                    {plainSummary &&
                      plainSummary.toLowerCase() !== entry.definition.toLowerCase() && (
                        <div className="glossary-plain-note">
                          <Sparkles size={12} />
                          <span>
                            <strong>Portal quick note:</strong> {plainSummary}
                          </span>
                        </div>
                      )}
                  </div>

                  {hasImages && (
                    <div className="glossary-entry-media">
                      {entry.images.map((imgSrc, idx) => (
                        <button
                          key={`${entry.id}-img-${idx}`}
                          type="button"
                          className="glossary-ill-thumb-btn"
                          onClick={() => setPreviewEntry({ ...entry, activeImgIndex: idx })}
                          title={`Enlarge botanical drawing for ${entry.term}`}
                          aria-label={`Enlarge drawing for ${entry.term}`}
                        >
                          <img
                            src={imgSrc}
                            alt={`${entry.term} botanical drawing ${idx + 1}`}
                            className="glossary-ill-thumb-img"
                            loading="lazy"
                            draggable={false}
                          />
                          <span className="glossary-ill-zoom-hint">
                            <ZoomIn size={13} />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom Pagination */}
        {totalPages > 1 && (
          <div className="glossary-pagination-footer">
            <button
              type="button"
              className="glossary-page-btn-lg"
              disabled={safePage <= 1}
              onClick={() => goToPage(safePage - 1)}
            >
              <ChevronLeft size={16} />
              <span>Previous</span>
            </button>

            <span className="glossary-page-indicator">
              Page <strong>{safePage}</strong> of {totalPages}
            </span>

            <button
              type="button"
              className="glossary-page-btn-lg"
              disabled={safePage >= totalPages}
              onClick={() => goToPage(safePage + 1)}
            >
              <span>Next</span>
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </section>

      {/* Illustration Lightbox Modal */}
      {previewEntry && (
        <div
          className="glossary-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Botanical drawing for ${previewEntry.term}`}
          onClick={() => setPreviewEntry(null)}
        >
          <div
            className="glossary-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="glossary-modal-header">
              <div>
                <span className="glossary-modal-eyebrow">
                  {previewEntry.isCustom ? 'Custom Botanical Term' : 'The Kew Plant Glossary'}
                </span>
                <h2 className="glossary-modal-term">{previewEntry.term}</h2>
              </div>
              <button
                type="button"
                className="glossary-modal-close"
                onClick={() => setPreviewEntry(null)}
                aria-label="Close drawing preview"
              >
                <X size={18} />
              </button>
            </div>

            <div className="glossary-modal-media-stage">
              <img
                src={previewEntry.images[previewEntry.activeImgIndex || 0]}
                alt={`${previewEntry.term} botanical drawing`}
                className="glossary-modal-img"
                draggable={false}
              />
            </div>

            {previewEntry.images.length > 1 && (
              <div className="glossary-modal-thumbs">
                {previewEntry.images.map((imgSrc, idx) => (
                  <button
                    key={`modal-thumb-${idx}`}
                    type="button"
                    className={`glossary-modal-thumb-btn ${
                      (previewEntry.activeImgIndex || 0) === idx ? 'active' : ''
                    }`}
                    onClick={() =>
                      setPreviewEntry((prev) => ({ ...prev, activeImgIndex: idx }))
                    }
                  >
                    <img src={imgSrc} alt={`Figure ${idx + 1}`} draggable={false} />
                  </button>
                ))}
              </div>
            )}

            <p className="glossary-modal-definition">{previewEntry.definition}</p>
          </div>
        </div>
      )}

      {/* Admin Add / Edit Glossary Term Modal */}
      {isEditorOpen && canModify && (
        <div
          className="glossary-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={editingEntry ? `Edit ${editingEntry.term}` : 'Add glossary term'}
          onClick={closeEditorModal}
        >
          <div
            className="glossary-modal-card glossary-editor-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="glossary-modal-header">
              <div>
                <span className="glossary-modal-eyebrow">Admin Glossary Editor</span>
                <h2 className="glossary-modal-term">
                  {editingEntry ? 'Edit Botanical Term' : 'Add Botanical Term'}
                </h2>
              </div>
              <button
                type="button"
                className="glossary-modal-close"
                onClick={closeEditorModal}
                disabled={isSaving}
                aria-label="Close glossary editor"
              >
                <X size={18} />
              </button>
            </div>

            <form className="glossary-editor-form" onSubmit={handleSaveTerm}>
              {formError && (
                <div className="glossary-editor-error" role="alert">
                  {formError}
                </div>
              )}

              <div className="glossary-editor-field">
                <label htmlFor="glossary-term-input">
                  Term <span className="glossary-required">*</span>
                </label>
                <input
                  id="glossary-term-input"
                  type="text"
                  value={formTerm}
                  onChange={(e) => setFormTerm(e.target.value)}
                  placeholder="e.g., Stipule"
                  autoFocus
                  required
                />
              </div>

              <div className="glossary-editor-field">
                <label htmlFor="glossary-definition-input">
                  Definition <span className="glossary-required">*</span>
                </label>
                <textarea
                  id="glossary-definition-input"
                  rows={4}
                  value={formDefinition}
                  onChange={(e) => setFormDefinition(e.target.value)}
                  placeholder="Enter clear botanical definition..."
                  required
                />
              </div>

              <div className="glossary-editor-field">
                <label htmlFor="glossary-image-input">
                  Botanical Drawing URL (optional)
                </label>
                <div className="glossary-editor-image-row">
                  <input
                    id="glossary-image-input"
                    type="text"
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    placeholder="https://... or /glossary/..."
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    style={{ display: 'none' }}
                  />
                  <button
                    type="button"
                    className="glossary-upload-btn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={14} />
                    <span>Upload</span>
                  </button>
                </div>
                {formImageUrl.trim() && (
                  <div className="glossary-editor-img-preview">
                    <img
                      src={formImageUrl.trim()}
                      alt="Drawing preview"
                      onError={() => setFormError('Could not load preview from the image URL.')}
                    />
                    <button
                      type="button"
                      className="glossary-editor-img-remove"
                      onClick={() => setFormImageUrl('')}
                      title="Remove drawing"
                    >
                      <X size={13} />
                      <span>Remove drawing</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="glossary-editor-footer">
                <button
                  type="button"
                  className="glossary-editor-cancel"
                  onClick={closeEditorModal}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="glossary-editor-submit"
                  disabled={isSaving}
                >
                  {isSaving
                    ? 'Saving...'
                    : editingEntry
                      ? 'Save Changes'
                      : 'Add Term'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
