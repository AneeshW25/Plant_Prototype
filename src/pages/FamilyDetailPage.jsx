import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Layers, Filter, Sparkles, FolderTree, Leaf, CheckSquare, Square } from 'lucide-react';
import { fetchAllPlants } from '../services/plantService';
import { cleanTaxonName, getAuthority } from '../utils/taxonomy';
import PlantCard from '../components/PlantCard';

export default function FamilyDetailPage({ comparedPlantIds = [], onToggleCompare }) {
  const { familyName } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const genusParam = searchParams.get('genus');

  const [allPlants, setAllPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedGenusFilter, setSelectedGenusFilter] = useState(genusParam || 'ALL');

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

  const decodedFamily = useMemo(() => {
    if (!familyName) return '';
    return decodeURIComponent(familyName).trim();
  }, [familyName]);

  const cleanFamTarget = useMemo(() => {
    return cleanTaxonName(decodedFamily).toLowerCase();
  }, [decodedFamily]);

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
        <div className="family-hero-badge">
          <FolderTree size={18} color="var(--icon-brand-color)" />
          <span>Botanical Family Overview</span>
        </div>
        <h1 className="family-hero-title">
          {cleanTitle} <span className="family-authority">{familyAuthority}</span>
        </h1>
        <p className="family-hero-desc">
          Taxonomic family classification comprising {generaList.length} distinct gen{generaList.length > 1 ? 'era' : 'us'} and {familyPlants.length} cataloged species in this specimen database.
        </p>

        {/* Quick Stats Grid */}
        <div className="family-stats-grid">
          <div className="stat-card">
            <span className="stat-value">{generaList.length}</span>
            <span className="stat-label">Genera</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{familyPlants.length}</span>
            <span className="stat-label">Species</span>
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
                isCompared={comparedPlantIds.includes(plant.id)}
                onToggleCompare={() => onToggleCompare(plant)}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
