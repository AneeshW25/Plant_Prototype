import React, { useState, useEffect } from 'react';

const SECTIONS = [
  { id: 'etymology', label: 'Etymology' },
  { id: 'classification', label: 'Taxonomy' },
  { id: 'synonyms', label: 'Synonyms' },
  { id: 'phenology', label: 'Phenology' },
  { id: 'description', label: 'Overview' },
  { id: 'organ-characteristics', label: 'Morphology' },
];

export default function PlantStickyNav() {
  const [activeSection, setActiveSection] = useState('etymology');

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 140;

      for (let i = SECTIONS.length - 1; i >= 0; i--) {
        const sectionEl = document.getElementById(SECTIONS[i].id);
        if (sectionEl) {
          const top = sectionEl.offsetTop;
          if (scrollPosition >= top) {
            setActiveSection(SECTIONS[i].id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id) => {
    const sectionEl = document.getElementById(id);
    if (sectionEl) {
      const yOffset = -110;
      const y = sectionEl.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
      setActiveSection(id);
    }
  };

  return (
    <nav className="detail-sticky-toc" aria-label="Page section navigation">
      <div className="toc-container">
        {SECTIONS.map((sec) => (
          <button
            key={sec.id}
            className={`toc-tab-item ${activeSection === sec.id ? 'active' : ''}`}
            onClick={() => scrollToSection(sec.id)}
            aria-current={activeSection === sec.id ? 'location' : undefined}
          >
            {sec.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
