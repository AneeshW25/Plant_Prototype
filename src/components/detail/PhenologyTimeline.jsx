import React from 'react';
import { Calendar } from 'lucide-react';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseMonthRange(str = '') {
  if (!str) return new Set();
  const lower = str.toLowerCase();
  
  if (lower.includes('all year') || lower.includes('throughout') || lower.includes('year round')) {
    return new Set(MONTHS.map((_, i) => i));
  }

  const activeMonths = new Set();
  MONTHS.forEach((month, idx) => {
    if (lower.includes(month.toLowerCase())) {
      activeMonths.add(idx);
    }
  });

  // Handle ranges like "March - June" or "Mar-Jun"
  const rangeMatch = lower.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*[-–to]+\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/i);
  if (rangeMatch) {
    const startIdx = MONTHS.findIndex(m => m.toLowerCase().startsWith(rangeMatch[1].toLowerCase().slice(0, 3)));
    const endIdx = MONTHS.findIndex(m => m.toLowerCase().startsWith(rangeMatch[2].toLowerCase().slice(0, 3)));
    if (startIdx !== -1 && endIdx !== -1) {
      if (startIdx <= endIdx) {
        for (let i = startIdx; i <= endIdx; i++) activeMonths.add(i);
      } else {
        for (let i = startIdx; i < 12; i++) activeMonths.add(i);
        for (let i = 0; i <= endIdx; i++) activeMonths.add(i);
      }
    }
  }

  return activeMonths;
}

export default function PhenologyTimeline({ floweringSeason, fruitingSeason }) {
  if (!floweringSeason && !fruitingSeason) return null;

  const floweringMonths = parseMonthRange(floweringSeason);
  const fruitingMonths = parseMonthRange(fruitingSeason);

  return (
    <div className="detail-section" id="phenology">
      <h3 className="section-title">
        <Calendar size={20} color="var(--accent-teal)" /> Phenology Timeline & Seasonal Schedule
      </h3>

      <div className="phenology-box">
        {floweringSeason && (
          <div className="phenology-item">
            <span className="phenology-label">🌸 Flowering Season:</span>
            <span className="phenology-val">{floweringSeason}</span>
          </div>
        )}
        {fruitingSeason && (
          <div className="phenology-item">
            <span className="phenology-label">🍇 Fruiting Season:</span>
            <span className="phenology-val">{fruitingSeason}</span>
          </div>
        )}
      </div>

      {/* Month-by-Month Visual Schedule Matrix */}
      <div className="phenology-schedule-wrapper">
        <div className="schedule-legend">
          <span className="legend-item legend-flower">
            <span className="legend-dot dot-flower" /> Flowering
          </span>
          <span className="legend-item legend-fruit">
            <span className="legend-dot dot-fruit" /> Fruiting
          </span>
        </div>

        <div className="months-grid">
          {MONTHS.map((month, idx) => {
            const isFlowering = floweringMonths.has(idx);
            const isFruiting = fruitingMonths.has(idx);

            return (
              <div key={month} className="month-cell">
                <span className="month-name">{month}</span>
                <div className="month-indicators">
                  <span className={`indicator-bar bar-flower ${isFlowering ? 'active' : ''}`} title={`${month}: Flowering`} />
                  <span className={`indicator-bar bar-fruit ${isFruiting ? 'active' : ''}`} title={`${month}: Fruiting`} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
