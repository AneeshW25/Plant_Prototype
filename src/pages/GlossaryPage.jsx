import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookMarked,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  Sparkles,
  X,
  ZoomIn
} from 'lucide-react';
import {
  BOTANICAL_GLOSSARY,
  KEW_GLOSSARY,
  KEW_GLOSSARY_STATS
} from '../utils/botanicalGlossary';

const ALPHABET = ['ALL', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '#'];
const PAGE_SIZE = 60;

function getFirstLetterBucket(term) {
  const ch = String(term || '').trim().charAt(0).toUpperCase();
  if (ch >= 'A' && ch <= 'Z') return ch;
  return '#';
}

export default function GlossaryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') ?? searchParams.get('term') ?? '';

  const [activeLetter, setActiveLetter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [previewEntry, setPreviewEntry] = useState(null);

  const searchInputRef = useRef(null);
  const gridTopRef = useRef(null);

  // Keyboard shortcuts: '/' to focus search, 'Escape' to close preview modal
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && previewEntry) {
        setPreviewEntry(null);
        return;
      }
      if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewEntry]);

  // Precompute letter counts
  const letterCounts = useMemo(() => {
    const counts = { ALL: 0, '#': 0 };
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') counts[ch] = 0;

    for (const entry of KEW_GLOSSARY) {
      counts.ALL += 1;
      const bucket = getFirstLetterBucket(entry.term);
      counts[bucket] = (counts[bucket] || 0) + 1;
    }
    return counts;
  }, []);

  // Filtered and relevance-ranked glossary entries
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    let list = KEW_GLOSSARY;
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
  }, [searchQuery, activeLetter]);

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
              <strong>{KEW_GLOSSARY_STATS.totalTerms.toLocaleString()}</strong>
              <span>Botanical Terms</span>
            </div>
            <div className="glossary-stat-pill">
              <strong>{KEW_GLOSSARY_STATS.totalIllustrations.toLocaleString()}</strong>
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
        </div>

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
                      <h2 className="glossary-entry-term">{entry.term}</h2>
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
                <span className="glossary-modal-eyebrow">The Kew Plant Glossary</span>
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
    </main>
  );
}
