import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { resetCustomFamily, saveCustomFamily } from '../services/familyService';

export default function FamilyEditorModal({ isOpen, familyInfo, onClose, onSaved }) {
  const [authority, setAuthority] = useState(familyInfo?.authority || '');
  const [commonName, setCommonName] = useState(familyInfo?.commonName || '');
  const [description, setDescription] = useState(familyInfo?.description || '');
  const [traitsText, setTraitsText] = useState(
    Array.isArray(familyInfo?.diagnosticTraits) ? familyInfo.diagnosticTraits.join('\n') : ''
  );
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen || !familyInfo) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanDescription = description.trim();
    if (!cleanDescription) {
      setError('Family description cannot be empty.');
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      const diagnosticTraits = traitsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const { family } = await saveCustomFamily({
        cleanName: familyInfo.cleanName,
        name: familyInfo.name,
        authority: authority.trim(),
        commonName: commonName.trim(),
        typeGenus: familyInfo.typeGenus || '',
        description: cleanDescription,
        diagnosticTraits
      });
      if (typeof onSaved === 'function') {
        onSaved(family);
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to save family changes.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRevert = async () => {
    if (isSaving) return;
    const confirmed = window.confirm(
      `Revert custom edits for family "${familyInfo.cleanName}" back to defaults?`
    );
    if (!confirmed) return;

    setIsSaving(true);
    setError('');
    try {
      await resetCustomFamily(familyInfo.cleanName);
      if (typeof onSaved === 'function') {
        onSaved(null);
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to revert family changes.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="glossary-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit family ${familyInfo.cleanName}`}
      onClick={() => !isSaving && onClose()}
    >
      <div
        className="glossary-modal-card family-editor-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="glossary-modal-header">
          <div>
            <span className="glossary-modal-eyebrow">Admin Family Editor</span>
            <h2 className="glossary-modal-term">Edit Family: {familyInfo.cleanName}</h2>
          </div>
          <button
            type="button"
            className="glossary-modal-close"
            onClick={() => !isSaving && onClose()}
            disabled={isSaving}
            aria-label="Close family editor"
          >
            <X size={18} />
          </button>
        </div>

        <form className="glossary-editor-form" onSubmit={handleSubmit}>
          {error && (
            <div className="glossary-editor-error" role="alert">
              {error}
            </div>
          )}

          <div className="family-editor-row">
            <div className="glossary-editor-field">
              <label htmlFor="family-authority-input">Authority</label>
              <input
                id="family-authority-input"
                type="text"
                value={authority}
                onChange={(e) => setAuthority(e.target.value)}
                placeholder="e.g., R.Br."
              />
            </div>

            <div className="glossary-editor-field">
              <label htmlFor="family-common-input">Common Name</label>
              <input
                id="family-common-input"
                type="text"
                value={commonName}
                onChange={(e) => setCommonName(e.target.value)}
                placeholder="e.g., Cashew / Mango Family"
              />
            </div>
          </div>

          <div className="glossary-editor-field">
            <label htmlFor="family-desc-input">
              Botanical Family Description <span className="glossary-required">*</span>
            </label>
            <textarea
              id="family-desc-input"
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter botanical morphological description for this family..."
              required
              autoFocus
            />
          </div>

          <div className="glossary-editor-field">
            <label htmlFor="family-traits-input">
              Key Diagnostic Features (one per line)
            </label>
            <textarea
              id="family-traits-input"
              rows={4}
              value={traitsText}
              onChange={(e) => setTraitsText(e.target.value)}
              placeholder="Alternate leaves, simple or pinnately compound..."
            />
          </div>

          <div className="family-editor-footer">
            {familyInfo.isCustom ? (
              <button
                type="button"
                className="family-editor-revert"
                onClick={handleRevert}
                disabled={isSaving}
              >
                <RotateCcw size={14} />
                <span>Revert to Default</span>
              </button>
            ) : (
              <span />
            )}

            <div className="glossary-editor-footer">
              <button
                type="button"
                className="glossary-editor-cancel"
                onClick={onClose}
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="glossary-editor-submit"
                disabled={isSaving}
              >
                {isSaving ? 'Saving...' : 'Save Family'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
