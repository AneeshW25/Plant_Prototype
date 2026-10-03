import React from 'react';
import { FolderTree, Sparkles, X, CheckCircle2, BookOpen } from 'lucide-react';
import { getFamilyInfo } from '../data/familyData';

export default function FamilyBanner({
  familyName,
  plants = [],
  onClearFamily,
  selectedGenus = null,
  onSelectGenus = null
}) {
  if (!familyName) return null;

  const info = getFamilyInfo(familyName, plants);
  if (!info) return null;

  return (
    <section className="family-spotlight-card" aria-label={`Botanical Family ${info.cleanName}`}>
      <div className="family-spotlight-header">
        <div className="family-spotlight-left">
          <div className="family-spotlight-badge">
            <FolderTree size={15} />
            <span>Botanical Family</span>
          </div>
          {info.commonName && (
            <span className="family-common-badge">
              <Sparkles size={12} /> {info.commonName}
            </span>
          )}
        </div>

        <div className="family-spotlight-actions">
          {onClearFamily && (
            <button
              type="button"
              onClick={onClearFamily}
              className="btn-family-spotlight-close"
              aria-label="Remove family filter and show all species"
              title="Show all families"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="family-spotlight-title-row">
        <h2 className="family-spotlight-title">
          {info.cleanName} {info.authority && <span className="family-spotlight-authority">{info.authority}</span>}
        </h2>
        <div className="family-spotlight-counts">
          <span className="count-pill"><strong>{info.speciesCount}</strong> Species</span>
          <span className="count-pill"><strong>{info.generaCount}</strong> Gen{info.generaCount > 1 ? 'era' : 'us'}</span>
        </div>
      </div>

      {/* Authoritative Botanical Description */}
      <div className="family-spotlight-desc-box">
        <div className="desc-box-label">
          <BookOpen size={14} />
          <span>Botanical Family Description</span>
        </div>
        <p className="family-spotlight-desc">
          {info.description}
        </p>
      </div>

      {/* Key Diagnostic Morphological Traits */}
      {info.diagnosticTraits && info.diagnosticTraits.length > 0 && (
        <div className="family-spotlight-traits">
          <span className="traits-label">Key Diagnostic Features:</span>
          <div className="traits-chips-wrap">
            {info.diagnosticTraits.map((trait, idx) => (
              <span key={idx} className="diagnostic-chip">
                <CheckCircle2 size={12} className="diagnostic-check" />
                <span>{trait}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* If genus filter is currently active inside family */}
      {selectedGenus && (
        <div className="family-genus-subfilter-indicator">
          <span>Filtering by genus: <strong><em>{selectedGenus}</em></strong></span>
          {onSelectGenus && (
            <button
              type="button"
              onClick={() => onSelectGenus(null)}
              className="btn-clear-genus-subfilter"
            >
              Show all genera in {info.cleanName}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
