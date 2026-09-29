import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Fuse from 'fuse.js';
import { ArrowLeft } from 'lucide-react';
import { fetchAllPlants } from '../services/plantService';

// Modular Compare Sub-Components
import CompareHeader from '../components/compare/CompareHeader';
import CompareSearchPanel from '../components/compare/CompareSearchPanel';
import CompareEmptyState from '../components/compare/CompareEmptyState';
import CompareMatrixTable from '../components/compare/CompareMatrixTable';

export default function ComparePage({ comparedPlantIds = [], onToggleCompare, onClearCompare }) {
  const [allPlants, setAllPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState(comparedPlantIds);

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
    if (comparedPlantIds && comparedPlantIds.length > 0) {
      setSelectedIds(comparedPlantIds);
    }
  }, [comparedPlantIds]);

  const selectedPlants = useMemo(() => {
    return allPlants.filter(p => selectedIds.includes(p.id));
  }, [allPlants, selectedIds]);

  const availablePlants = useMemo(() => {
    return allPlants.filter(p => !selectedIds.includes(p.id));
  }, [allPlants, selectedIds]);

  const fuse = useMemo(() => {
    return new Fuse(allPlants, {
      keys: [
        { name: 'name', weight: 0.35 },
        { name: 'sanskritName', weight: 0.25 },
        { name: 'commonName', weight: 0.2 },
        { name: 'classification.genus', weight: 0.1 },
        { name: 'classification.species', weight: 0.1 }
      ],
      threshold: 0.35
    });
  }, [allPlants]);

  const searchedPlants = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return fuse.search(searchQuery).map(res => res.item);
  }, [fuse, searchQuery]);

  const handleSelectPlant = (plantId, replaceIndex = null) => {
    if (!plantId) return;
    if (replaceIndex !== null && replaceIndex >= 0 && replaceIndex < selectedIds.length) {
      const updated = [...selectedIds];
      updated[replaceIndex] = plantId;
      setSelectedIds(updated);
      const plantToToggle = allPlants.find(p => p.id === plantId);
      if (plantToToggle && onToggleCompare) {
        onToggleCompare(plantToToggle);
      }
    } else {
      if (!selectedIds.includes(plantId)) {
        const updated = [...selectedIds, plantId];
        setSelectedIds(updated);
        const plantToToggle = allPlants.find(p => p.id === plantId);
        if (plantToToggle && onToggleCompare) {
          onToggleCompare(plantToToggle);
        }
      }
    }
  };

  const handleRemovePlant = (plantId) => {
    const updated = selectedIds.filter(id => id !== plantId);
    setSelectedIds(updated);
    if (onToggleCompare) {
      onToggleCompare({ id: plantId });
    }
  };

  const handleClear = () => {
    setSelectedIds([]);
    if (onClearCompare) {
      onClearCompare();
    }
  };

  const handleApplyPreset = (pairIds = []) => {
    setSelectedIds(pairIds);
    if (onToggleCompare) {
      allPlants.forEach(p => {
        if (pairIds.includes(p.id) && !comparedPlantIds.includes(p.id)) {
          onToggleCompare(p);
        }
      });
    }
  };

  const allTraitSections = useMemo(() => {
    const sections = new Set();
    selectedPlants.forEach(plant => {
      if (plant.traits) {
        Object.keys(plant.traits).forEach(key => sections.add(key));
      }
    });
    return Array.from(sections);
  }, [selectedPlants]);

  if (loading) {
    return (
      <main className="page-container">
        <Link to="/" className="back-nav">
          <ArrowLeft size={18} /> Back to Botanical Catalog
        </Link>
        <div style={{ padding: '4rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <h2>Loading Botanical Comparison Engine...</h2>
        </div>
      </main>
    );
  }

  return (
    <main className="page-container">
      {/* Compare Page Header */}
      <CompareHeader
        selectedCount={selectedPlants.length}
        onClear={handleClear}
      />

      {/* Plant Search & Selection Control Panel */}
      <CompareSearchPanel
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchedPlants={searchedPlants}
        selectedIds={selectedIds}
        onSelectPlant={handleSelectPlant}
        onRemovePlant={handleRemovePlant}
      />

      {/* Empty State Validation when < 2 plants selected */}
      {selectedPlants.length < 2 && (
        <CompareEmptyState
          allPlants={allPlants}
          selectedIds={selectedIds}
          selectedPlants={selectedPlants}
          onSelectPlant={handleSelectPlant}
          onApplyPreset={handleApplyPreset}
        />
      )}

      {/* Comparison Matrix Table when >= 2 plants selected */}
      {selectedPlants.length >= 2 && (
        <CompareMatrixTable
          selectedPlants={selectedPlants}
          availablePlants={availablePlants}
          allTraitSections={allTraitSections}
          onSelectPlant={handleSelectPlant}
          onRemovePlant={handleRemovePlant}
        />
      )}
    </main>
  );
}
