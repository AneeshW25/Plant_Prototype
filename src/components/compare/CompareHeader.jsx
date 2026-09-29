import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, X, Layers } from 'lucide-react';

export default function CompareHeader({ selectedCount = 0, onClear }) {
  return (
    <div className="compare-header-block">
      <div className="compare-top-nav">
        <Link to="/" className="back-nav" style={{ marginBottom: 0 }}>
          <ArrowLeft size={18} /> Return to Catalog
        </Link>

        {selectedCount > 0 && (
          <button
            onClick={onClear}
            className="btn-clear-matrix"
            aria-label="Clear selected plants from matrix"
          >
            <X size={16} /> Clear Selection
          </button>
        )}
      </div>

      <div className="compare-hero-title">
        <div className="matrix-badge">
          <Layers size={14} /> Side-by-Side Morphological Analysis
        </div>
        <h1>Taxonomic Trait Comparison Matrix</h1>
        <p>
          Search and select at least 2 plant species by scientific name, Sanskrit name, or common name to compare their botanical characteristics side-by-side.
        </p>
      </div>
    </div>
  );
}
