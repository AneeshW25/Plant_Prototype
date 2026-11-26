import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import CatalogPage from './pages/CatalogPage';
import PlantDetailPage from './pages/PlantDetailPage';
import PlantImagePage from './pages/PlantImagePage';
import ComparePage from './pages/ComparePage';
import FamilyDetailPage from './pages/FamilyDetailPage';
import AddPlantPage from './pages/AddPlantPage';
import LoginPage from './pages/LoginPage';
import TraitComparer from './components/TraitComparer';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { staticPlantCatalog } from './data/plantsData';

function PortalDisplay({
  comparedPlantIds,
  handleToggleCompare,
  handleClearCompare,
  isCompareModalOpen,
  setIsCompareModalOpen,
  selectedPlants,
}) {
  return (
    <>
      <Header
        compareCount={comparedPlantIds.length}
        onOpenCompare={() => setIsCompareModalOpen(true)}
      />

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
        <Route
          path="/add-plant"
          element={
            <ProtectedRoute adminOnly>
              <AddPlantPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <TraitComparer
        selectedPlants={selectedPlants}
        onRemovePlant={(id) => handleToggleCompare({ id })}
        onClearAll={handleClearCompare}
        onClose={() => setIsCompareModalOpen(false)}
        isOpen={isCompareModalOpen}
      />
    </>
  );
}

export default function App() {
  const [comparedPlantIds, setComparedPlantIds] = useState([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  const handleToggleCompare = (plant) => {
    setComparedPlantIds((prev) => {
      if (prev.includes(plant.id)) {
        return prev.filter((id) => id !== plant.id);
      } else {
        return [...prev, plant.id];
      }
    });
  };

  const handleClearCompare = () => {
    setComparedPlantIds([]);
    setIsCompareModalOpen(false);
  };

  const selectedPlants = staticPlantCatalog.filter((p) =>
    comparedPlantIds.includes(p.id)
  );

  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Login Gateway */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Botanical Research Portal */}
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <PortalDisplay
                  comparedPlantIds={comparedPlantIds}
                  handleToggleCompare={handleToggleCompare}
                  handleClearCompare={handleClearCompare}
                  isCompareModalOpen={isCompareModalOpen}
                  setIsCompareModalOpen={setIsCompareModalOpen}
                  selectedPlants={selectedPlants}
                />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
