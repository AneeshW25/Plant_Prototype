import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, X, Layers, Printer, Share2, Mail, Check } from 'lucide-react';

export default function CompareHeader({
  selectedCount = 0,
  onClear,
  onPrint,
  onShare,
  onEmail,
  canMail = false,
  isCopied = false
}) {
  return (
    <header className="compare-hero-header">
      {/* Top Utility Navigation Bar */}
      <div className="compare-top-nav">
        <Link to="/" className="compare-back-btn" aria-label="Return to Botanical Catalog">
          <ArrowLeft size={16} />
          <span>Return to Catalog</span>
        </Link>

        {/* Action Controls Group */}
        <div className="compare-top-actions">
          {selectedCount >= 2 && (
            <>
              {/* Print / Export Report Button */}
              <button
                type="button"
                className="btn-compare-action print-btn"
                onClick={onPrint}
                title="Print textual comparison matrix"
                aria-label="Print comparison report"
              >
                <Printer size={15} />
                <span className="action-btn-text">Print / PDF</span>
              </button>

              {/* Email & Share Actions (Botanist Mail Access) */}
              {canMail && (
                <>
                  <button
                    type="button"
                    className="btn-compare-action share-btn"
                    onClick={onEmail}
                    title="Suggest plant, trait, or nomenclature changes via Gmail (taxonomy.rari@gmail.com)"
                    aria-label="Suggest taxonomic changes"
                  >
                    <Mail size={15} />
                    <span className="action-btn-text">Suggest Change</span>
                  </button>

                  <button
                    type="button"
                    className={`btn-compare-action share-btn ${isCopied ? 'copied' : ''}`}
                    onClick={onShare}
                    title="Copy shareable link"
                    aria-label="Share comparison link"
                  >
                    {isCopied ? <Check size={15} /> : <Share2 size={15} />}
                    <span className="action-btn-text">{isCopied ? 'Link Copied!' : 'Share'}</span>
                  </button>
                </>
              )}
            </>
          )}

          {/* Clear Selection Button */}
          {selectedCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="btn-compare-action clear-btn"
              title="Clear comparison matrix"
              aria-label="Clear selected plants"
            >
              <X size={15} />
              <span>Clear ({selectedCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Hero Headline */}
      <div className="compare-hero-content">
        <div className="compare-badge-row">
          <span className="compare-category-badge">
            <Layers size={14} />
            <span>Botanical Trait Comparison</span>
          </span>
          {selectedCount >= 2 && (
            <span className="compare-status-indicator">
              Comparing <strong>{selectedCount}</strong> Species
            </span>
          )}
        </div>

        <h1 className="compare-main-title">Taxonomic Trait Comparison Matrix</h1>
        <p className="compare-hero-description">
          Side-by-side textual analysis of morphological traits, vegetative characters, reproductive organs, and phenology.
        </p>
      </div>
    </header>
  );
}
