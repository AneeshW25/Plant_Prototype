import React from 'react';
import { Leaf } from 'lucide-react';

export default function PlantDetailHeader({ plant }) {
  if (!plant) return null;

  return (
    <div className="hero-banner-text-only">
      <div className="detail-header">
        <div className="detail-family-row">
          <span className="family-tag-badge">
            <Leaf size={14} /> {plant.classification?.family || 'Botanical'}
          </span>
        </div>

        <h1 className="detail-scientific">{plant.name}</h1>

        <div className="names-box">
          <div className="name-item">
            <span className="name-label">Sanskrit Name:</span>
            <span className="name-value sanskrit-val">{plant.sanskritName || 'Not recorded'}</span>
          </div>
          <div className="name-item">
            <span className="name-label">Common Name:</span>
            <span className="name-value">{plant.commonName || 'Not recorded'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
