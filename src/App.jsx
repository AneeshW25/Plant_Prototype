import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import CatalogPage from './pages/CatalogPage';
import PlantDetailPage from './pages/PlantDetailPage';
import PlantImagePage from './pages/PlantImagePage';
import ComparePage from './pages/ComparePage';
import FamilyDetailPage from './pages/FamilyDetailPage';
import GlossaryPage from './pages/GlossaryPage';
import AddPlantPage from './pages/AddPlantPage';
import LoginPage from './pages/LoginPage';
import TraitComparer from './components/TraitComparer';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { staticPlantCatalog } from './data/plantsData';
import { PERMISSIONS } from './utils/rbac';

function isProtectedImageTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  if (target.tagName === 'IMG') return true;
  return Boolean(
    target.closest(
      '[data-protected-image], .annotated-image-wrap, .lightbox-overlay, .lightbox-zoom-stage, .organ-main-photo-card, .organ-thumb-btn, .morph-organ-card-thumb, .compare-organ-photo-card, .compare-header-photo-wrapper, .card-image-box, .card-img-wrapper, .gallery-item, .featured-image, .figure-preview-img-container'
    )
  );
}

function PortalDisplay() {
  const [comparedPlantIds, setComparedPlantIds] = useState([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  // Prevent saving or dragging specimen images across the portal
  useEffect(() => {
    const handleContextMenu = (e) => {
      if (isProtectedImageTarget(e.target)) {
        e.preventDefault();
      }
    };

    const handleDragStart = (e) => {
      if (isProtectedImageTarget(e.target)) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && ['s', 'p'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('dragstart', handleDragStart, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('dragstart', handleDragStart, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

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
          path="/glossary"
          element={<GlossaryPage />}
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
        {/* Public Login Page */}
        <Route path="/login" element={<LoginPage />} />

        {/* Botanical Research Portal (direct public view access; modify routes remain protected) */}
        <Route
          path="/*"
          element={<PortalDisplay key={portalSessionKey} />}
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
