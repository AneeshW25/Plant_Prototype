import React, { useState } from 'react';
import { X, Mail, Send, Edit3, PlusCircle, Tag, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  SUGGESTION_TYPES,
  TAXONOMY_TEAM_EMAIL,
  openTaxonomySuggestionGmail
} from '../utils/mail';

const TYPE_ICONS = {
  modify: Edit3,
  'add-species': PlusCircle,
  nomenclature: Tag,
  traits: Sparkles
};

function TaxonomicSuggestionForm({
  onClose,
  defaultType,
  plant,
  defaultSpecies,
  contextUrl,
  user
}) {
  const [requestType, setRequestType] = useState(defaultType);
  const [speciesName, setSpeciesName] = useState(plant?.name || defaultSpecies || '');
  const [familyName, setFamilyName] = useState(plant?.classification?.family || '');
  const [details, setDetails] = useState('');

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    openTaxonomySuggestionGmail({
      requestType,
      speciesName,
      familyName,
      details,
      submittedBy: user?.displayName || user?.identifier || 'Botanist',
      submitterEmail: user?.email || '',
      referenceUrl: contextUrl || (typeof window !== 'undefined' ? window.location.href : '')
    });
    if (onClose) onClose();
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '1.25rem'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--modal-bg, #0d1a14)',
          border: '1px solid var(--accent-teal, #14b8a6)',
          borderRadius: 'var(--radius-lg, 14px)',
          width: '100%',
          maxWidth: '560px',
          padding: '1.5rem',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.7)',
          color: 'var(--text-main, #f1f5f9)'
        }}
      >
        {/* Modal Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', gap: '0.75rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Mail size={20} color="var(--accent-teal, #14b8a6)" />
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-main)' }}>
                Suggest Taxonomic Changes via Gmail
              </h3>
            </div>
            <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Sends proposal to <strong style={{ color: 'var(--accent-teal)' }}>{TAXONOMY_TEAM_EMAIL}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close suggestion dialog"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {/* Request Type Pills */}
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
              Suggestion Type
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.45rem' }}>
              {SUGGESTION_TYPES.map((type) => {
                const Icon = TYPE_ICONS[type.value] || Mail;
                const active = requestType === type.value;
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => {
                      setRequestType(type.value);
                      if (type.value === 'add-species' && plant?.name && speciesName === plant.name) {
                        setSpeciesName('');
                        setFamilyName('');
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.5rem 0.7rem',
                      borderRadius: 'var(--radius-md, 8px)',
                      border: active ? '1px solid var(--accent-teal, #14b8a6)' : '1px solid var(--border-glass, rgba(255,255,255,0.12))',
                      background: active ? 'rgba(20, 184, 166, 0.16)' : 'rgba(255, 255, 255, 0.03)',
                      color: active ? 'var(--accent-teal, #14b8a6)' : 'var(--text-main)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <Icon size={14} />
                    <span>{type.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Species & Family */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '0.65rem' }}>
            <div>
              <label htmlFor="suggest-species" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                Species / Taxon Name
              </label>
              <input
                id="suggest-species"
                type="text"
                className="form-input"
                placeholder={requestType === 'add-species' ? 'e.g. Bauhinia variegata L.' : 'Scientific name'}
                value={speciesName}
                onChange={(e) => setSpeciesName(e.target.value)}
                style={{ width: '100%', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label htmlFor="suggest-family" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                Family
              </label>
              <input
                id="suggest-family"
                type="text"
                className="form-input"
                placeholder="e.g. Fabaceae Lindl."
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                style={{ width: '100%', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {/* Details */}
          <div>
            <label htmlFor="suggest-details" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
              Suggested Changes / New Species Details
            </label>
            <textarea
              id="suggest-details"
              className="form-textarea"
              rows={5}
              placeholder={
                requestType === 'add-species'
                  ? 'Describe taxonomic classification, Sanskrit/common names, key morphological characters, and specimen source...'
                  : requestType === 'nomenclature'
                    ? 'Specify updated scientific name, authority, synonyms/basionyms, or etymology correction...'
                    : 'Describe what needs to be added or modified (organ traits, phenology, description, or specimen photos)...'
              }
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical' }}
            />
          </div>

          {/* Footer Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.25rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: 'var(--radius-md, 8px)',
                border: '1px solid var(--border-glass, rgba(255,255,255,0.12))',
                background: 'rgba(255, 255, 255, 0.04)',
                color: 'var(--text-muted)',
                fontSize: '0.86rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.55rem 1.15rem',
                borderRadius: 'var(--radius-md, 8px)',
                border: 'none',
                background: 'linear-gradient(135deg, var(--primary, #10b981), var(--accent-teal, #14b8a6))',
                color: '#042f2e',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Send size={15} />
              <span>Compose in Gmail</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TaxonomicSuggestionModal({
  isOpen,
  onClose,
  defaultType = 'modify',
  plant = null,
  defaultSpecies = '',
  contextUrl = ''
}) {
  const { user, canMail } = useAuth();
  if (!isOpen || !canMail) return null;

  return (
    <TaxonomicSuggestionForm
      key={`${defaultType}-${plant?.id || defaultSpecies}`}
      onClose={onClose}
      defaultType={defaultType}
      plant={plant}
      defaultSpecies={defaultSpecies}
      contextUrl={contextUrl}
      user={user}
    />
  );
}
