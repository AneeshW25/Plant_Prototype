import React from 'react';
import { FolderTree, Sparkles, X, CheckCircle2, BookOpen, Leaf } from 'lucide-react';
import { getGenusInfo } from '../data/genusData.js';

export default function GenusBanner({
  genusName,
  plants = [],
  onClearGenus,
  onSelectFamily
}) {
  if (!genusName) return null;

  const info = getGenusInfo(genusName, plants);
  if (!info) return null;

  return (
    <section className="genus-spotlight-card" aria-label={`Botanical Genus ${info.cleanName}`}>
      <div className="genus-spotlight-header">
        <div className="genus-spotlight-left">
          <div className="genus-spotlight-badge">
            <Leaf size={14} />
            <span>Botanical Genus</span>
          </div>

          {info.cleanFamily && (
            <button
              type="button"
              className="genus-family-chip"
              onClick={() => onSelectFamily && onSelectFamily(info.cleanFamily)}
              title={`View ${info.cleanFamily} family overview`}
            >
              <FolderTree size={12} />
              <span>Family: {info.cleanFamily}</span>
            </button>
          )}

          {info.commonName && (
            <span className="genus-common-badge">
              <Sparkles size={12} /> {info.commonName}
            </span>
          )}
        </div>

        <div className="genus-spotlight-actions">
          {onClearGenus && (
            <button
              type="button"
              onClick={onClearGenus}
              className="btn-genus-spotlight-close"
              aria-label="Remove genus filter"
              title="Show all species"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="genus-spotlight-title-row">
        <h2 className="genus-spotlight-title">
          <em>{info.cleanName}</em> {info.authority && <span className="genus-spotlight-authority">{info.authority}</span>}
        </h2>
        <div className="genus-spotlight-counts">
          <span className="count-pill"><strong>{info.speciesCount}</strong> Species in DB</span>
        </div>
      </div>

      {/* Authoritative Botanical Description */}
      <div className="genus-spotlight-desc-box">
        <div className="desc-box-label">
          <BookOpen size={14} />
          <span>Botanical Genus Description</span>
        </div>
        <p className="genus-spotlight-desc">
          {info.description}
        </p>
      </div>

      {/* Key Diagnostic Morphological Traits */}
      {info.diagnosticTraits && info.diagnosticTraits.length > 0 && (
        <div className="genus-spotlight-traits">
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
    </section>
  );
}
