import React, { useEffect, useState } from 'react';
import { FolderTree, Sparkles, X, BookOpen, Edit3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getFamilyInfo } from '../data/familyData';
import { fetchAndSyncCustomFamilies } from '../services/familyService';
import FamilyDiagnosticFeatures from './FamilyDiagnosticFeatures';
import FamilyEditorModal from './FamilyEditorModal';

export default function FamilyBanner({
  familyName,
  plants = [],
  onClearFamily,
  selectedGenus = null,
  onSelectGenus = null
}) {
  const { canModify } = useAuth();
  const [familyRevision, setFamilyRevision] = useState(0);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  useEffect(() => {
    const refreshFamilies = () => setFamilyRevision((rev) => rev + 1);
    window.addEventListener('flora:families-updated', refreshFamilies);
    fetchAndSyncCustomFamilies().then(refreshFamilies);
    return () => {
      window.removeEventListener('flora:families-updated', refreshFamilies);
    };
  }, []);

  if (!familyName) return null;

  void familyRevision;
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
          {canModify && (
            <button
              type="button"
              className="btn-admin-inline-edit subtle"
              onClick={() => setIsEditorOpen(true)}
            >
              <Edit3 size={13} />
              <span>Edit Family</span>
            </button>
          )}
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

      {/* Key Diagnostic Morphological Traits with Specimen Media and Interactive Glossary */}
      {((info.diagnosticFeaturesWithMedia && info.diagnosticFeaturesWithMedia.length > 0) ||
        (info.diagnosticTraits && info.diagnosticTraits.length > 0)) && (
        <FamilyDiagnosticFeatures
          diagnosticTraits={info.diagnosticTraits}
          diagnosticFeaturesWithMedia={info.diagnosticFeaturesWithMedia}
          familyName={info.cleanName}
        />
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

      {canModify && isEditorOpen && (
        <FamilyEditorModal
          key={info.cleanName}
          isOpen={isEditorOpen}
          familyInfo={info}
          onClose={() => setIsEditorOpen(false)}
          onSaved={() => setFamilyRevision((rev) => rev + 1)}
        />
      )}
    </section>
  );
}
