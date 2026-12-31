import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Edit3, FolderTree, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchAllPlants } from '../services/plantService';
import { fetchAndSyncCustomFamilies } from '../services/familyService';
import { cleanTaxonName, getAuthority } from '../utils/taxonomy';
import { getFamilyInfo } from '../data/familyData';
import PlantCard from '../components/PlantCard';
import GenusBanner from '../components/GenusBanner';
import FamilyDiagnosticFeatures from '../components/FamilyDiagnosticFeatures';
import FamilyEditorModal from '../components/FamilyEditorModal';

export default function FamilyDetailPage() {
  const { canModify } = useAuth();
  const { familyName } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const genusParam = searchParams.get('genus');

  const [allPlants, setAllPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedGenusFilter, setSelectedGenusFilter] = useState(genusParam || 'ALL');
  const [familyRevision, setFamilyRevision] = useState(0);
  const [isFamilyEditorOpen, setIsFamilyEditorOpen] = useState(false);

  useEffect(() => {
    if (genusParam) {
      setSelectedGenusFilter(genusParam);
    }
  }, [genusParam]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const data = await fetchAllPlants();
      setAllPlants(data);
      setLoading(false);
    }
    loadData();
  }, []);

  useEffect(() => {
    const refreshFamilies = () => setFamilyRevision((rev) => rev + 1);
    window.addEventListener('flora:families-updated', refreshFamilies);
    fetchAndSyncCustomFamilies().then(refreshFamilies);
    return () => {
      window.removeEventListener('flora:families-updated', refreshFamilies);
    };
  }, []);

  const decodedFamily = useMemo(() => {
    if (!familyName) return '';
    return decodeURIComponent(familyName).trim();
  }, [familyName]);

  const cleanFamTarget = useMemo(() => {
    return cleanTaxonName(decodedFamily).toLowerCase();
  }, [decodedFamily]);

  const familyInfo = useMemo(() => {
    void familyRevision;
    return getFamilyInfo(decodedFamily, allPlants) || {};
  }, [decodedFamily, allPlants, familyRevision]);

  // Plants belonging to this family
  const familyPlants = useMemo(() => {
    return allPlants.filter(p => {
      const famName = p.classification?.family || '';
      return cleanTaxonName(famName).toLowerCase() === cleanFamTarget || famName.toLowerCase().includes(cleanFamTarget);
    });
  }, [allPlants, cleanFamTarget]);

  // Extract authority citation from family text
  const familyAuthority = useMemo(() => {
    if (familyPlants.length > 0 && familyPlants[0].classification?.family) {
      return getAuthority(familyPlants[0].classification.family);
    }
    return '';
  }, [familyPlants]);

  // Distinct Genera in this family
  const generaList = useMemo(() => {
    const map = new Map();
    familyPlants.forEach(p => {
      const rawGen = p.classification?.genus || 'Unknown';
      const cleanGen = cleanTaxonName(rawGen);
      if (!map.has(cleanGen)) {
        map.set(cleanGen, {
          genusName: cleanGen,
          fullGenus: rawGen,
          authority: getAuthority(rawGen),
          count: 0
        });
      }
      map.get(cleanGen).count += 1;
    });
    return Array.from(map.values()).sort((a, b) => a.genusName.localeCompare(b.genusName));
  }, [familyPlants]);

  // Filtered plants by selected genus filter
  const displayedPlants = useMemo(() => {
    if (selectedGenusFilter === 'ALL') return familyPlants;
    return familyPlants.filter(p => {
      const g = cleanTaxonName(p.classification?.genus || '');
      return g.toLowerCase() === selectedGenusFilter.toLowerCase();
    });
  }, [familyPlants, selectedGenusFilter]);

  if (loading) {
    return (
      <main className="family-page-container">
        <div className="loading-container" style={{ textAlign: 'center', padding: '5rem 0' }}>
          <Sparkles className="spin-icon" size={32} color="var(--primary)" />
          <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Loading Family Taxonomy...</p>
        </div>
      </main>
    );
  }

  const cleanTitle = cleanTaxonName(decodedFamily) || decodedFamily;

  return (
    <main className="family-page-container">
      {/* Breadcrumb Navigation */}
      <nav className="breadcrumb-nav">
        <Link to="/" className="breadcrumb-link">
          <ArrowLeft size={16} /> Back to Catalog
        </Link>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">Family: {cleanTitle}</span>
      </nav>

      {/* Hero Header Card */}
      <section className="family-hero-card">
        <div className="family-hero-badge-row">
          <div className="family-hero-badge-left">
            <div className="family-hero-badge">
              <FolderTree size={16} />
              <span>Botanical Family Overview</span>
            </div>
            {familyInfo.commonName && (
              <span className="family-hero-common-tag">
                <Sparkles size={13} /> {familyInfo.commonName}
              </span>
            )}
          </div>
          {canModify && (
            <button
              type="button"
              className="btn-admin-inline-edit"
              onClick={() => setIsFamilyEditorOpen(true)}
            >
              <Edit3 size={14} />
              <span>Edit Family</span>
            </button>
          )}
        </div>

        <h1 className="family-hero-title">
          {cleanTitle} <span className="family-authority">{familyInfo.authority || familyAuthority}</span>
        </h1>

        {/* Botanical Description Section */}
        <div className="family-page-desc-box">
          <div className="desc-box-label-row">
            <div className="desc-box-label">
              <span>Botanical Morphological Description</span>
            </div>
            {canModify && (
              <button
                type="button"
                className="btn-admin-inline-edit subtle"
                onClick={() => setIsFamilyEditorOpen(true)}
              >
                <Edit3 size={13} />
                <span>Edit Description</span>
              </button>
            )}
          </div>
          <p className="family-hero-desc">
            {familyInfo.description}
          </p>
        </div>

        {/* Diagnostic Morphological Features with Specimen Photos & Interactive Botanical Glossary */}
        {((familyInfo.diagnosticFeaturesWithMedia && familyInfo.diagnosticFeaturesWithMedia.length > 0) ||
          (familyInfo.diagnosticTraits && familyInfo.diagnosticTraits.length > 0)) && (
          <FamilyDiagnosticFeatures
            diagnosticTraits={familyInfo.diagnosticTraits}
            diagnosticFeaturesWithMedia={familyInfo.diagnosticFeaturesWithMedia}
            familyName={cleanTitle}
          />
        )}

        {/* Quick Stats Grid */}
        <div className="family-stats-grid">
          <div className="stat-card">
            <span className="stat-value">{generaList.length}</span>
            <span className="stat-label">Genera in DB</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{familyPlants.length}</span>
            <span className="stat-label">Species Cataloged</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">
              {familyPlants.filter(p => p.sanskritName && p.sanskritName !== ' - ').length}
            </span>
            <span className="stat-label">Sanskrit Names</span>
          </div>
        </div>
      </section>

      {/* Genera Breakdown & Filters */}
      <section className="family-genera-section">
        <div className="section-header">
          <h2>Genera in {cleanTitle}</h2>
          <span className="section-subtitle">Filter species list by genus</span>
        </div>

        <div className="genera-pill-filters">
          <button
            className={`genus-pill ${selectedGenusFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => {
              setSelectedGenusFilter('ALL');
              setSearchParams({});
            }}
          >
            All Genera ({familyPlants.length})
          </button>
          {generaList.map(gen => (
            <button
              key={gen.genusName}
              className={`genus-pill ${selectedGenusFilter.toLowerCase() === gen.genusName.toLowerCase() ? 'active' : ''}`}
              onClick={() => {
                setSelectedGenusFilter(gen.genusName);
                setSearchParams({ genus: gen.genusName });
              }}
            >
              <em>{gen.genusName}</em> ({gen.count})
            </button>
          ))}
        </div>
      </section>

      {/* Genus Spotlight when a genus is clicked/filtered */}
      {selectedGenusFilter !== 'ALL' && (
        <GenusBanner
          genusName={selectedGenusFilter}
          plants={familyPlants}
          onClearGenus={() => {
            setSelectedGenusFilter('ALL');
            setSearchParams({});
          }}
        />
      )}

      {/* Species Catalog Grid */}
      <section className="family-species-section">
        <div className="section-header" style={{ marginBottom: '1.5rem' }}>
          <h2>
            Species Catalog {selectedGenusFilter !== 'ALL' && `(Genus: ${selectedGenusFilter})`}
          </h2>
          <span className="section-subtitle">
            Displaying {displayedPlants.length} species card{displayedPlants.length > 1 ? 's' : ''}
          </span>
        </div>

        {displayedPlants.length === 0 ? (
          <div className="empty-genus-state">
            <p>No species found matching genus "{selectedGenusFilter}".</p>
            <button className="btn-secondary-sm" onClick={() => setSelectedGenusFilter('ALL')}>
              Show All Genera
            </button>
          </div>
        ) : (
          <div className="plant-grid">
            {displayedPlants.map(plant => (
              <PlantCard
                key={plant.id || plant.slug}
                plant={plant}
              />
            ))}
          </div>
        )}
      </section>

      {canModify && isFamilyEditorOpen && (
        <FamilyEditorModal
          key={familyInfo.cleanName || cleanTitle}
          isOpen={isFamilyEditorOpen}
          familyInfo={familyInfo}
          onClose={() => setIsFamilyEditorOpen(false)}
          onSaved={() => setFamilyRevision((rev) => rev + 1)}
        />
      )}
    </main>
  );
}
