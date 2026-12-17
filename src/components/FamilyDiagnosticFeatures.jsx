import React from 'react';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import GlossaryTooltip from './detail/GlossaryTooltip';

export default function FamilyDiagnosticFeatures({
  diagnosticTraits = [],
  diagnosticFeaturesWithMedia = []
}) {
  const traitsList =
    Array.isArray(diagnosticTraits) && diagnosticTraits.length > 0
      ? diagnosticTraits
      : Array.isArray(diagnosticFeaturesWithMedia)
        ? diagnosticFeaturesWithMedia.map((item) => item?.feature).filter(Boolean)
        : [];

  if (traitsList.length === 0) return null;

  return (
    <div className="family-diagnostic-section">
      <div className="family-diagnostic-header">
        <div className="family-diagnostic-heading-wrap">
          <Sparkles size={16} className="feature-sparkle-icon" />
          <h3 className="family-diagnostic-title">
            Key Diagnostic Botanical Features
          </h3>
        </div>
        <p className="family-diagnostic-subtitle">
          Hover or tap highlighted terms for botanical glossary definitions.
        </p>
      </div>

      <div className="traits-chips-wrap">
        {traitsList.map((trait, idx) => (
          <span key={idx} className="diagnostic-chip">
            <CheckCircle2 size={13} className="diagnostic-check" />
            <span>
              <GlossaryTooltip text={trait} />
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
