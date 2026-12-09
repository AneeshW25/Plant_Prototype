import React, { useMemo } from 'react';
import { FileText, Sparkles } from 'lucide-react';
import { usePlantContext } from '../../context/PlantContext';
import { stripFigureReferences } from '../../utils/morphDescription';

/**
 * Taxonomic Overview & Description
 * Renders the full botanical narrative description in continuous, readable paragraphs.
 */
export default function TaxonomicDescriptionSection({ plant: propPlant }) {
  const contextData = usePlantContext() || {};
  const plant = propPlant || contextData.plant;
  const descriptionText = plant?.description;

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

  if (!plant || !plant.description || paragraphs.length === 0) return null;

  return (
    <div className="detail-section" id="description" style={{ marginTop: '2.5rem' }}>
      <h3 className="section-title">
        <FileText size={20} color="var(--accent-teal)" /> Taxonomic Overview & Description
      </h3>

      <div className="description-card-box">
        <div className="description-paragraphs-wrapper" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {paragraphs.map((paragraph, idx) => (
            <p key={idx} className="description-paragraph">
              {paragraph}
            </p>
          ))}
        </div>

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
