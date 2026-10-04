import React, { createContext, useContext } from 'react';

const PlantContext = createContext({
  plant: null,
  allSpecimenImages: [],
  onOpenLightbox: null
});

export function PlantProvider({ plant, allSpecimenImages = [], onOpenLightbox = null, children }) {
  return (
    <PlantContext.Provider value={{ plant, allSpecimenImages, onOpenLightbox }}>
      {children}
    </PlantContext.Provider>
  );
}

export function usePlantContext() {
  return useContext(PlantContext);
}

export default PlantContext;
