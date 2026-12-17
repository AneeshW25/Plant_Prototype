import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Crosshair, Edit2, MapPin, Move, Plus, Trash2, X } from 'lucide-react';
import { BOTANICAL_GLOSSARY, getAllGlossaryEntries, lookupBotanicalTerm } from '../utils/botanicalGlossary';
import { clientPointToImagePercent, computeRenderedImageRect } from '../utils/imageRect';

const COMMON_ANNOTATION_LABELS = [
  'Leaf base',
  'Leaf apex',
  'Margin',
  'Adaxial (ventral)',
  'Abaxial (dorsal)',
  'Petiole'
];

function createPinId() {
  return `pin-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Controlled admin-only annotation editor for placing, dragging, editing,
 * and removing morphological pins on specimen photographs.
 */
export default function AnnotationEditor({
  imageUrl,
  initial = [],
  onChange,
  onSave,
  onClose,
  organLabel = 'Specimen',
  imageTitle,
  onTitleChange,
  onTitleCommit,
  disabled = false,
  saveStatus = 'idle',
  saveError = ''
}) {
  const [pins, setPins] = useState(() => (Array.isArray(initial) ? initial : []));
  const [draft, setDraft] = useState(null);
  const [editingPinId, setEditingPinId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [renderedRect, setRenderedRect] = useState(null);

  const stageRef = useRef(null);
  const imgRef = useRef(null);
  const overlayRef = useRef(null);
  const labelInputRef = useRef(null);
  const didDragRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const pinsRef = useRef(pins);

  const labelDatalistId = useId();
  const glossaryDatalistId = useId();

  useEffect(() => {
    pinsRef.current = pins;
  }, [pins]);

  const [glossaryEntries, setGlossaryEntries] = useState(() => getAllGlossaryEntries());

  useEffect(() => {
    const onGlossaryUpdated = () => setGlossaryEntries(getAllGlossaryEntries());
    window.addEventListener('flora:glossary-updated', onGlossaryUpdated);
    return () => window.removeEventListener('flora:glossary-updated', onGlossaryUpdated);
  }, []);

  const glossaryTerms = useMemo(() => {
    const set = new Set(Object.keys(BOTANICAL_GLOSSARY));
    for (const entry of glossaryEntries) {
      if (entry?.term) set.add(entry.term);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [glossaryEntries]);

  const emitChange = useCallback(
    (nextPins) => {
      setPins(nextPins);
      if (typeof onChange === 'function') onChange(nextPins);
      if (typeof onSave === 'function') onSave(nextPins);
    },
    [onChange, onSave]
  );

  const measureImageRect = useCallback(() => {
    const imgEl = imgRef.current;
    if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return;
    const width = imgEl.clientWidth;
    const height = imgEl.clientHeight;
    const nextRect = computeRenderedImageRect(
      width,
      height,
      imgEl.naturalWidth,
      imgEl.naturalHeight,
      'contain'
    );
    if (!nextRect) return;
    setRenderedRect({
      left: imgEl.offsetLeft + nextRect.left,
      top: imgEl.offsetTop + nextRect.top,
      width: nextRect.width,
      height: nextRect.height
    });
  }, []);

  useEffect(() => {
    if (!imageUrl || typeof document === 'undefined') return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && typeof onClose === 'function') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [imageUrl, onClose]);

  useEffect(() => {
    const imgEl = imgRef.current;
    const target = imgEl || stageRef.current;
    if (!target) return undefined;

    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      measureImageRect();
    }
    const rafId = requestAnimationFrame(measureImageRect);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        measureImageRect();
      });
      observer.observe(target);
    }
    window.addEventListener('resize', measureImageRect);

    return () => {
      cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      window.removeEventListener('resize', measureImageRect);
    };
  }, [measureImageRect, imageUrl]);

  useEffect(() => {
    if (draft && labelInputRef.current) {
      labelInputRef.current.focus();
    }
  }, [draft]);

  useEffect(() => {
    if (!draggingId) return undefined;

    const handlePointerMove = (e) => {
      const overlayEl = overlayRef.current;
      if (!overlayEl) return;
      const dist = Math.hypot(
        e.clientX - dragStartRef.current.x,
        e.clientY - dragStartRef.current.y
      );
      if (dist > 3) {
        didDragRef.current = true;
      }
      const pos = clientPointToImagePercent(
        e.clientX,
        e.clientY,
        overlayEl.getBoundingClientRect()
      );
      if (!pos) return;
      setPins((prev) =>
        prev.map((pin) =>
          pin.id === draggingId ? { ...pin, x: pos.x, y: pos.y } : pin
        )
      );
    };

    const handlePointerUp = () => {
      setDraggingId(null);
      emitChange(pinsRef.current);
      setTimeout(() => {
        didDragRef.current = false;
      }, 0);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggingId, emitChange]);

  const handleOverlayClick = (e) => {
    if (disabled || didDragRef.current) return;
    if (e.target.closest('.annotation-editor-pin')) return;

    const overlayEl = overlayRef.current;
    if (!overlayEl) return;
    const coords = clientPointToImagePercent(
      e.clientX,
      e.clientY,
      overlayEl.getBoundingClientRect()
    );
    if (!coords) return;

    setEditingPinId(null);
    setDraft({
      x: coords.x,
      y: coords.y,
      label: '',
      note: '',
      term: ''
    });
  };

  const handlePinPointerDown = (e, pin) => {
    if (disabled) return;
    e.stopPropagation();
    e.preventDefault();
    didDragRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setDraggingId(pin.id);
  };

  const handleEditPin = (pin) => {
    if (disabled) return;
    setEditingPinId(pin.id);
    setDraft({
      x: pin.x,
      y: pin.y,
      label: pin.label || '',
      note: pin.note || '',
      term: pin.term || ''
    });
  };

  const handleDeletePin = (pinId) => {
    if (disabled) return;
    const next = pins.filter((p) => p.id !== pinId);
    if (editingPinId === pinId) {
      setEditingPinId(null);
      setDraft(null);
    }
    emitChange(next);
  };

  const handleSaveDraft = (e) => {
    if (e) e.preventDefault();
    if (!draft) return;
    const cleanLabel = draft.label.trim();
    if (!cleanLabel) return;

    const entry = {
      id: editingPinId || createPinId(),
      x: Number(draft.x),
      y: Number(draft.y),
      label: cleanLabel
    };
    if (draft.note?.trim()) entry.note = draft.note.trim();
    if (draft.term?.trim()) entry.term = draft.term.trim();

    const next = editingPinId
      ? pins.map((p) => (p.id === editingPinId ? entry : p))
      : [...pins, entry];

    setDraft(null);
    setEditingPinId(null);
    emitChange(next);
  };

  const handleCancelDraft = () => {
    setDraft(null);
    setEditingPinId(null);
  };

  const handleDone = async () => {
    if (draft?.label?.trim()) {
      const cleanLabel = draft.label.trim();
      const entry = {
        id: editingPinId || createPinId(),
        x: Number(draft.x),
        y: Number(draft.y),
        label: cleanLabel
      };
      if (draft.note?.trim()) entry.note = draft.note.trim();
      if (draft.term?.trim()) entry.term = draft.term.trim();

      const next = editingPinId
        ? pins.map((p) => (p.id === editingPinId ? entry : p))
        : [...pins, entry];
      emitChange(next);
      setDraft(null);
      setEditingPinId(null);
    }
    if (typeof onTitleCommit === 'function') {
      onTitleCommit();
    }
    if (typeof onClose === 'function') {
      await onClose();
    }
  };

  const matchedGlossary = useMemo(() => {
    if (!draft?.term?.trim()) return null;
    return lookupBotanicalTerm(draft.term.trim());
  }, [draft]);

  if (!imageUrl) return null;

  const editorModalContent = (
    <div
      className="annotation-editor-fullscreen"
      role="dialog"
      aria-modal="true"
      aria-label={`Annotate ${organLabel} Photo`}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="annotation-editor-root is-fullscreen">
        <div className="annotation-editor-header">
          <div className="annotation-editor-title">
            <Crosshair size={16} />
            <span>Annotate {organLabel} Photo</span>
            <span className="annotation-editor-hint">
              Click anywhere on the image to place a pin. Drag existing pins to adjust.
            </span>
          </div>

          {typeof onClose === 'function' && (
            <div className="annotation-editor-header-actions">
              {saveStatus === 'saving' && (
                <span className="annotation-save-status is-saving">Saving to database...</span>
              )}
              {saveStatus === 'saved' && (
                <span className="annotation-save-status is-saved">Saved to database</span>
              )}
              <button
                type="button"
                className="btn-annotation-done"
                onClick={handleDone}
                disabled={saveStatus === 'saving'}
              >
                <Check size={15} /> {saveStatus === 'saving' ? 'Saving...' : 'Done'}
              </button>
              <button
                type="button"
                className="btn-annotation-close"
                onClick={onClose}
                disabled={saveStatus === 'saving'}
                title="Close Fullscreen Annotator (Esc)"
                aria-label="Close Fullscreen Annotator"
              >
                <X size={18} />
              </button>
            </div>
          )}
        </div>

        {saveError && (
          <div className="annotation-save-error-banner" role="alert">
            {saveError}
          </div>
        )}

      <div className="annotation-editor-workspace">
        <div className="annotation-editor-stage" ref={stageRef}>
          <div className="annotation-editor-img-box">
            <img
              ref={imgRef}
              src={imageUrl}
              alt={`${organLabel} annotation preview`}
              onLoad={measureImageRect}
              draggable={false}
              className="annotation-editor-img"
            />
            {renderedRect && (
              <div
                ref={overlayRef}
                className="annotation-editor-overlay"
                style={{
                  left: `${renderedRect.left}px`,
                  top: `${renderedRect.top}px`,
                  width: `${renderedRect.width}px`,
                  height: `${renderedRect.height}px`
                }}
                onClick={handleOverlayClick}
                role="presentation"
              >
                {pins.map((pin, idx) => {
                  const flipLeft = pin.x > 70;
                  const isEditing = editingPinId === pin.id;
                  return (
                    <div
                      key={pin.id}
                      className={`annotation-pin annotation-editor-pin ${
                        flipLeft ? 'flip-left' : ''
                      } ${isEditing ? 'is-editing' : ''} ${
                        draggingId === pin.id ? 'is-dragging' : ''
                      }`}
                      style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                      onPointerDown={(e) => handlePinPointerDown(e, pin)}
                      title={`${pin.label} (${Math.round(pin.x)}%, ${Math.round(pin.y)}%)`}
                    >
                      <span className="annotation-pin-dot">{idx + 1}</span>
                      <span className="annotation-pin-chip">{pin.label}</span>
                    </div>
                  );
                })}

                {draft && !editingPinId && (
                  <div
                    className={`annotation-pin annotation-editor-pin is-draft ${
                      draft.x > 70 ? 'flip-left' : ''
                    }`}
                    style={{ left: `${draft.x}%`, top: `${draft.y}%` }}
                  >
                    <span className="annotation-pin-dot">+</span>
                    <span className="annotation-pin-chip">
                      {draft.label.trim() || 'New pin'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="annotation-editor-sidebar">
          {typeof onTitleChange === 'function' && (
            <div className="annotation-pin-form">
              <div className="annotation-pin-field">
                <label htmlFor="annotation-photo-title-input">Photo Title</label>
                <input
                  id="annotation-photo-title-input"
                  type="text"
                  value={imageTitle || ''}
                  onChange={(e) => onTitleChange(e.target.value)}
                  onBlur={() => typeof onTitleCommit === 'function' && onTitleCommit()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder={`e.g. ${organLabel} closeup...`}
                />
              </div>
            </div>
          )}
          {draft ? (
            <div className="annotation-pin-form">
              <div className="annotation-pin-form-head">
                <strong>{editingPinId ? 'Edit Annotation Pin' : 'New Annotation Pin'}</strong>
                <span className="annotation-pin-coords">
                  {Math.round(draft.x)}%, {Math.round(draft.y)}%
                </span>
              </div>

              <div className="annotation-pin-field">
                <label>Label *</label>
                <input
                  ref={labelInputRef}
                  type="text"
                  list={labelDatalistId}
                  value={draft.label}
                  onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                  placeholder="e.g. Leaf base, Leaf apex..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveDraft();
                    }
                  }}
                />
                <datalist id={labelDatalistId}>
                  {COMMON_ANNOTATION_LABELS.map((lbl) => (
                    <option key={lbl} value={lbl} />
                  ))}
                </datalist>
              </div>

              <div className="annotation-pin-field">
                <label>Note (optional)</label>
                <textarea
                  rows={2}
                  value={draft.note}
                  onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                  placeholder="Descriptive detail shown on pin hover..."
                />
              </div>

              <div className="annotation-pin-field">
                <label>Glossary Term (optional)</label>
                <input
                  type="text"
                  list={glossaryDatalistId}
                  value={draft.term}
                  onChange={(e) => setDraft({ ...draft, term: e.target.value })}
                  placeholder="e.g. Acuminate, Cordate, Petiole..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveDraft();
                    }
                  }}
                />
                <datalist id={glossaryDatalistId}>
                  {glossaryTerms.map((termKey) => (
                    <option key={termKey} value={termKey} />
                  ))}
                </datalist>
                {draft.term?.trim() && (
                  <small
                    className={`annotation-glossary-match ${
                      matchedGlossary ? 'is-matched' : ''
                    }`}
                  >
                    {matchedGlossary
                      ? `Glossary match: ${matchedGlossary.term} — ${matchedGlossary.definition.slice(0, 80)}${matchedGlossary.definition.length > 80 ? '...' : ''}`
                      : 'No exact glossary entry found (stored as custom term)'}
                  </small>
                )}
              </div>

              <div className="annotation-pin-form-actions">
                <button
                  type="button"
                  className="btn-annotation-add"
                  disabled={!draft.label.trim()}
                  onClick={handleSaveDraft}
                >
                  <Plus size={14} />
                  {editingPinId ? 'Update' : 'Add'}
                </button>
                <button
                  type="button"
                  className="btn-annotation-cancel"
                  onClick={handleCancelDraft}
                >
                  <X size={14} />
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="annotation-empty-prompt">
              <MapPin size={16} />
              <span>Click on the specimen photo to drop a morphological pin.</span>
            </div>
          )}

          <div className="annotation-pin-list">
            <div className="annotation-pin-list-head">
              <span>Placed Pins ({pins.length})</span>
              {pins.length > 0 && (
                <span className="annotation-drag-tip">
                  <Move size={11} /> Drag to reposition
                </span>
              )}
            </div>

            {pins.length === 0 ? (
              <p className="annotation-pin-list-empty">No pins on this photo yet.</p>
            ) : (
              <ul>
                {pins.map((pin, idx) => (
                  <li
                    key={pin.id}
                    className={`annotation-pin-item ${
                      editingPinId === pin.id ? 'is-selected' : ''
                    }`}
                  >
                    <div className="annotation-pin-item-info">
                      <span className="annotation-pin-index">{idx + 1}</span>
                      <div>
                        <div className="annotation-pin-item-label">{pin.label}</div>
                        {pin.note && (
                          <div className="annotation-pin-item-note">{pin.note}</div>
                        )}
                        <div className="annotation-pin-item-meta">
                          <span>
                            {Math.round(pin.x)}%, {Math.round(pin.y)}%
                          </span>
                          {pin.term && (
                            <span className="annotation-term-tag">{pin.term}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="annotation-pin-item-actions">
                      <button
                        type="button"
                        onClick={() => handleEditPin(pin)}
                        title="Edit pin"
                        disabled={disabled}
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        className="is-danger"
                        onClick={() => handleDeletePin(pin.id)}
                        title="Delete pin"
                        disabled={disabled}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(editorModalContent, document.body);
  }
  return editorModalContent;
}
