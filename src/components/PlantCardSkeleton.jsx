import React from 'react';

export default function PlantCardSkeleton() {
  return (
    <div className="plant-card-skeleton">
      <div className="skeleton-img-box" />
      <div className="skeleton-body">
        <div className="skeleton-line title-line" />
        <div className="skeleton-line tag-line" />
        <div className="skeleton-line text-line" />
        <div className="skeleton-line text-line short-line" />
      </div>
    </div>
  );
}
