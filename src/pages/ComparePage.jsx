import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchAllPlants } from '../services/plantService';
import { isPlantOpenable } from '../utils/taxonomy';
import { useAuth } from '../context/AuthContext';
import TaxonomicSuggestionModal from '../components/TaxonomicSuggestionModal';

// Modular Compare Sub-Components
import CompareHeader from '../components/compare/CompareHeader';
import CompareSearchPanel from '../components/compare/CompareSearchPanel';
import CompareEmptyState from '../components/compare/CompareEmptyState';
import CompareMatrixTable from '../components/compare/CompareMatrixTable';

export default function ComparePage({ comparedPlantIds = [], onToggleCompare, onClearCompare }) {
  const { canMail } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [allPlants, setAllPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rowFilter, setRowFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState(comparedPlantIds);
  const [isCopied, setIsCopied] = useState(false);
  const [isSuggestModalOpen, setIsSuggestModalOpen] = useState(false);

  // 1. Initial Load of all plants
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const data = await fetchAllPlants();
      setAllPlants(data);
      setLoading(false);
    }
    loadData();
  }, []);

  // 2. Sync URL query parameter '?plants=id1,id2' with selectedIds
  useEffect(() => {
    const plantsParam = searchParams.get('plants');
    if (plantsParam) {
      const idsFromUrl = plantsParam.split(',').map(s => s.trim()).filter(Boolean);
      if (idsFromUrl.length > 0) {
        setSelectedIds(idsFromUrl);
        return;
      }
    }

    if (comparedPlantIds && comparedPlantIds.length > 0) {
      setSelectedIds(comparedPlantIds);
    }
  }, [comparedPlantIds, searchParams]);

  // Update URL whenever selectedIds changes
  const updateUrlParams = useCallback((newIds) => {
    if (newIds && newIds.length > 0) {
      setSearchParams({ plants: newIds.join(',') }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  }, [setSearchParams]);

  // Derived plant lists (only Amba and Kaju are comparable; all others remain listed as options)
  const selectedPlants = useMemo(() => {
    return selectedIds
      .map(id => allPlants.find(p => p.id === id || p.slug === id))
      .filter(p => p && isPlantOpenable(p));
  }, [allPlants, selectedIds]);

  const availablePlants = useMemo(() => {
    const currentIdSet = new Set(selectedPlants.map(p => p.id));
    return allPlants.filter(p => !currentIdSet.has(p.id));
  }, [allPlants, selectedPlants]);

  // Handler: Add or Swap a plant (only Amba and Kaju can be compared)
  const handleSelectPlant = (plantId, replaceIndex = null) => {
    if (!plantId) return;
    const targetPlant = allPlants.find(p => p.id === plantId || p.slug === plantId);
    if (!targetPlant || !isPlantOpenable(targetPlant)) return;

    let updated;
    if (replaceIndex !== null && replaceIndex >= 0 && replaceIndex < selectedIds.length) {
      updated = [...selectedIds];
      updated[replaceIndex] = targetPlant.id;
    } else {
      if (!selectedIds.includes(targetPlant.id)) {
        updated = [...selectedIds, targetPlant.id];
      } else {
        updated = selectedIds;
      }
    }

    setSelectedIds(updated);
    updateUrlParams(updated);
    if (onToggleCompare) {
      onToggleCompare(targetPlant);
    }
  };

  // Handler: Remove a plant
  const handleRemovePlant = (plantId) => {
    const updated = selectedIds.filter(id => id !== plantId);
    setSelectedIds(updated);
    updateUrlParams(updated);
    if (onToggleCompare) {
      onToggleCompare({ id: plantId });
    }
  };

  // Handler: Clear all selections
  const handleClear = () => {
    setSelectedIds([]);
    updateUrlParams([]);
    if (onClearCompare) {
      onClearCompare();
    }
  };

  // Handler: Apply preset comparison pair (only Amba and Kaju can be compared)
  const handleApplyPreset = (pairIds = []) => {
    const validIds = pairIds.filter(id => {
      const match = allPlants.find(p => p.id === id || p.slug === id);
      return match && isPlantOpenable(match);
    });
    if (validIds.length < 2) return;

    setSelectedIds(validIds);
    updateUrlParams(validIds);
    if (onToggleCompare) {
      allPlants.forEach(p => {
        if (validIds.includes(p.id) && !comparedPlantIds.includes(p.id)) {
          onToggleCompare(p);
        }
      });
    }
  };

  // Handler: Suggest changes via Gmail to taxonomy.rari@gmail.com (Botanist only)
  const handleEmailCompare = () => {
    if (!canMail || selectedPlants.length === 0) return;
    setIsSuggestModalOpen(true);
  };

  // Handler: Share link
  const handleShare = async () => {
    if (!canMail) return;
    try {
      const url = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const tempInput = document.createElement('input');
        tempInput.value = url;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    } catch {
      alert(`Shareable Link: ${window.location.href}`);
    }
  };

  // All unique morphological trait sections in standard botanical order
  const allTraitSections = useMemo(() => {
    const STANDARD_ORDER = [
      'plant habit',
      'stem & bark',
      'foliage & leaf',
      'inflorescence & position',
      'flower',
      'calyx',
      'corolla',
      'disk',
      'androecium',
      'gynoecium',
      'fruit & seed',
      'fruit',
      'seed'
    ];
    const sections = new Set();
    selectedPlants.forEach(plant => {
      if (plant.traits) {
        Object.keys(plant.traits).forEach(key => sections.add(key));
      }
    });
    return Array.from(sections).sort((a, b) => {
      const ia = STANDARD_ORDER.indexOf(a.toLowerCase().trim());
      const ib = STANDARD_ORDER.indexOf(b.toLowerCase().trim());
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [selectedPlants]);

  if (loading) {
    return (
      <main className="compare-page-layout loading-state">
        <div className="compare-loading-card">
          <div className="compare-loading-spinner" />
          <h2>Loading Botanical Comparison...</h2>
          <p>Assembling textual taxonomic descriptors and diagnostic traits.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="compare-page-layout">
      {/* 1. Header with back link, title, and actions */}
      <CompareHeader
        selectedCount={selectedPlants.length}
        onClear={handleClear}
        onShare={handleShare}
        onEmail={handleEmailCompare}
        canMail={canMail}
        isCopied={isCopied}
      />

      {/* 2. Compact Plant Management Bar & Trait Filter */}
      {selectedPlants.length > 0 && (
        <CompareSearchPanel
          selectedPlants={selectedPlants}
          availablePlants={availablePlants}
          rowFilter={rowFilter}
          setRowFilter={setRowFilter}
          onSelectPlant={handleSelectPlant}
          onRemovePlant={handleRemovePlant}
        />
      )}

      {/* 3. Empty & Low-Selection State (< 2 species) */}
      {selectedPlants.length < 2 && (
        <CompareEmptyState
          allPlants={allPlants}
          selectedIds={selectedIds}
          selectedPlants={selectedPlants}
          onSelectPlant={handleSelectPlant}
          onApplyPreset={handleApplyPreset}
        />
      )}

      {/* 4. Pure Textual Comparison Matrix Table (>= 2 species) */}
      {selectedPlants.length >= 2 && (
        <CompareMatrixTable
          selectedPlants={selectedPlants}
          availablePlants={availablePlants}
          allTraitSections={allTraitSections}
          rowFilter={rowFilter}
          onSelectPlant={handleSelectPlant}
          onRemovePlant={handleRemovePlant}
        />
      )}

      {canMail && (
        <TaxonomicSuggestionModal
          isOpen={isSuggestModalOpen}
          onClose={() => setIsSuggestModalOpen(false)}
          defaultType="modify"
          defaultSpecies={selectedPlants.map(p => p.name).join(' vs ')}
        />
      )}
    </main>
  );
}
