import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import TaxonomySidebar from './components/TaxonomySidebar';
import CatalogPage from './pages/CatalogPage';
import PlantDetailPage from './pages/PlantDetailPage';
import PlantImagePage from './pages/PlantImagePage';
import ComparePage from './pages/ComparePage';
import FamilyDetailPage from './pages/FamilyDetailPage';
import TraitComparer from './components/TraitComparer';
import { staticPlantCatalog } from './data/plantsData';

export default function App() {
  const [comparedPlantIds, setComparedPlantIds] = useState([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  const handleToggleCompare = (plant) => {
    setComparedPlantIds(prev => {
      if (prev.includes(plant.id)) {
        return prev.filter(id => id !== plant.id);
      } else {
        return [...prev, plant.id];
      }
    });
  };

  const handleClearCompare = () => {
    setComparedPlantIds([]);
    setIsCompareModalOpen(false);
  };

  const selectedPlants = staticPlantCatalog.filter(p => comparedPlantIds.includes(p.id));

  return (
    <Router>
      <Header 
        compareCount={comparedPlantIds.length} 
        onOpenCompare={() => setIsCompareModalOpen(true)}
      />

      {/* PERMANENT STANDING TAXONOMY SIDEBAR */}
      <TaxonomySidebar />

      <Routes>
        <Route 
          path="/" 
          element={
            <CatalogPage 
              comparedPlantIds={comparedPlantIds}
              onToggleCompare={handleToggleCompare}
              onClearCompare={handleClearCompare}
            />
          } 
        />
        <Route 
          path="/family/:familyName" 
          element={
            <FamilyDetailPage 
              comparedPlantIds={comparedPlantIds}
              onToggleCompare={handleToggleCompare}
            />
          } 
        />
        <Route 
          path="/plant/:slug" 
          element={
            <PlantDetailPage 
              comparedPlantIds={comparedPlantIds}
              onToggleCompare={handleToggleCompare}
            />
          } 
        />
        <Route 
          path="/plant/:slug/image/:category" 
          element={<PlantImagePage />} 
        />
        <Route 
          path="/compare" 
          element={
            <ComparePage 
              comparedPlantIds={comparedPlantIds}
              onToggleCompare={handleToggleCompare}
              onClearCompare={handleClearCompare}
            />
          } 
        />
      </Routes>

      <TraitComparer
        selectedPlants={selectedPlants}
        onRemovePlant={(id) => handleToggleCompare({ id })}
        onClearAll={handleClearCompare}
        onClose={() => setIsCompareModalOpen(false)}
        isOpen={isCompareModalOpen}
      />
    </Router>
  );
}
