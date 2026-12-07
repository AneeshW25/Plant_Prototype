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
import { AuthProvider, useAuth } from './context/AuthContext';
import { staticPlantCatalog } from './data/plantsData';
import { PERMISSIONS } from './utils/rbac';

function PortalDisplay() {
  const [comparedPlantIds, setComparedPlantIds] = useState([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  const handleToggleCompare = (plant) => {
    setComparedPlantIds((prev) => {
      if (prev.includes(plant.id)) {
        return prev.filter((id) => id !== plant.id);
      }
      return [...prev, plant.id];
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
            <ProtectedRoute requiredPermission={PERMISSIONS.MODIFY}>
              <AddPlantPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/edit-plant/:slug"
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.MODIFY}>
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

function AppRoutes() {
  const { user, sessionVersion } = useAuth();
  const portalSessionKey = `${user?.id || 'guest'}-${sessionVersion}`;

  return (
    <Router>
      <Routes>
        {/* Public Login Gateway */}
        <Route path="/login" element={<LoginPage />} />

        {/* Protected Botanical Research Portal */}
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <PortalDisplay key={portalSessionKey} />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
