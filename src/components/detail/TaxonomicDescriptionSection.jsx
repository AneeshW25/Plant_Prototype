import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Edit3, FileText, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePlantContext } from '../../context/PlantContext';
import { saveCustomPlant } from '../../services/plantService';
import { stripFigureReferences } from '../../utils/morphDescription';

/**
 * Taxonomic Overview & Description
 * Renders the full botanical narrative description in continuous, readable paragraphs,
 * with inline admin editing support.
 */
export default function TaxonomicDescriptionSection({ plant: propPlant, onPlantUpdated }) {
  const { canModify } = useAuth();
  const contextData = usePlantContext() || {};
  const plant = propPlant || contextData.plant;
  const updatePlant = onPlantUpdated || contextData.onUpdatePlant;
  const descriptionText = plant?.description;

  const [isEditing, setIsEditing] = useState(false);
  const [draftDescription, setDraftDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  const paragraphs = useMemo(() => {
    if (!descriptionText) return [];

    // Split by multiple newlines or single newlines if formatted as paragraphs
    const raw = stripFigureReferences(String(descriptionText).trim());
    const parts = raw.split(/\n\s*\n|\r\n\s*\r\n/);

    // If only 1 part was found and it contains single newlines with complete sentences, split them
    const list =
      parts.length === 1 && parts[0].includes('\n')
        ? parts[0].split(/\n+/).map((p) => p.trim()).filter(Boolean)
        : parts.map((p) => p.trim()).filter(Boolean);

    // Deduplicate identical paragraphs if repeated
    return Array.from(new Set(list));
  }, [descriptionText]);

  if (!plant) return null;
  if (!canModify && (!plant.description || paragraphs.length === 0)) return null;

  const openEditor = () => {
    setDraftDescription(plant.description || '');
    setSaveError('');
    setSaveNotice('');
    setIsEditing(true);
  };

  const cancelEditor = () => {
    if (isSaving) return;
    setIsEditing(false);
    setSaveError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!canModify) return;

    const cleanDescription = draftDescription.trim();
    if (!cleanDescription) {
      setSaveError('Species description cannot be empty.');
      return;
    }

    setIsSaving(true);
    setSaveError('');
    try {
      const updated = await saveCustomPlant({
        ...plant,
        description: cleanDescription
      });
      if (typeof updatePlant === 'function') {
        updatePlant(updated);
      }
      setIsEditing(false);
      setSaveNotice('Species description updated.');
    } catch (err) {
      setSaveError(err?.message || 'Unable to save species description.');
    } finally {
      setIsSaving(false);
    }
  };

  const targetKey = plant.slug || plant.id;

  return (
    <div className="detail-section" id="description" style={{ marginTop: '2.5rem' }}>
      <div className="section-title-row">
        <h3 className="section-title" style={{ marginBottom: 0 }}>
          <FileText size={20} color="var(--accent-teal)" /> Taxonomic Overview & Description
        </h3>

        {canModify && !isEditing && (
          <button
            type="button"
            className="btn-admin-inline-edit subtle"
            onClick={openEditor}
          >
            <Edit3 size={13} />
            <span>{paragraphs.length > 0 ? 'Edit Description' : 'Add Description'}</span>
          </button>
        )}
      </div>

      <div className="description-card-box">
        {saveNotice && (
          <div className="species-desc-notice" role="status">
            <span>
              <Check size={14} /> {saveNotice}
            </span>
            <button
              type="button"
              onClick={() => setSaveNotice('')}
              aria-label="Dismiss notification"
            >
              <X size={13} />
            </button>
          </div>
        )}

        {isEditing && canModify ? (
          <form className="species-desc-editor-form" onSubmit={handleSave}>
            {saveError && (
              <div className="glossary-editor-error" role="alert">
                {saveError}
              </div>
            )}

            <textarea
              className="species-desc-textarea"
              rows={7}
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              placeholder="Enter botanical species narrative description (use blank lines to separate paragraphs)..."
              required
              autoFocus
            />

            <div className="species-desc-editor-actions">
              {targetKey && (
                <Link
                  to={`/edit-plant/${encodeURIComponent(targetKey)}`}
                  className="species-full-editor-link"
                >
                  Open full species editor →
                </Link>
              )}
              <div className="glossary-editor-footer">
                <button
                  type="button"
                  className="glossary-editor-cancel"
                  onClick={cancelEditor}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="glossary-editor-submit"
                  disabled={isSaving}
                >
                  {isSaving ? 'Saving...' : 'Save Description'}
                </button>
              </div>
            </div>
          </form>
        ) : paragraphs.length > 0 ? (
          <div className="description-paragraphs-wrapper" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {paragraphs.map((paragraph, idx) => (
              <p key={idx} className="description-paragraph">
                {paragraph}
              </p>
            ))}
          </div>
        ) : (
          <p className="description-paragraph" style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
            No narrative description recorded yet. Use Edit Description above to add one.
          </p>
        )}

        <div className="description-meta-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-teal)', fontSize: '0.8rem' }}>
            <Sparkles size={14} />
            <span>Botanical Morphology Narrative</span>
          </div>
        </div>
      </div>
    </div>
  );
}
