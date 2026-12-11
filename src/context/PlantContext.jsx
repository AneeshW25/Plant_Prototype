import React, { createContext, useContext } from 'react';

const PlantContext = createContext({
  plant: null,
  allSpecimenImages: [],
  onOpenLightbox: null,
  onUpdatePlant: null
});

export function PlantProvider({
  plant,
  allSpecimenImages = [],
  onOpenLightbox = null,
  onUpdatePlant = null,
  children
}) {
  return (
    <PlantContext.Provider value={{ plant, allSpecimenImages, onOpenLightbox, onUpdatePlant }}>
      {children}
    </PlantContext.Provider>
  );
}

export function usePlantContext() {
  return useContext(PlantContext);
}

export default PlantContext;
