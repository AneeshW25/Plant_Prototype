import React, { useState, useEffect, memo } from 'react';
import { Sun, Moon } from 'lucide-react';

function ThemeToggle() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('botany_theme') || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('botany_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <button
      onClick={toggleTheme}
      className="theme-toggle-btn"
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      style={{
        background: 'rgba(255, 255, 255, 0.08)',
        border: '1px solid var(--border-glass)',
        color: 'var(--primary-light)',
        padding: '0.5rem 0.85rem',
        borderRadius: '20px',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.4rem',
        fontSize: '0.85rem',
        fontWeight: 600,
        minHeight: '44px',
        minWidth: '44px',
        transition: 'all 0.2s ease'
      }}
    >
      {theme === 'dark' ? (
        <>
          <Sun size={16} color="var(--accent)" />
          <span>Light Mode</span>
        </>
      ) : (
        <>
          <Moon size={16} color="var(--primary)" />
          <span>Dark Mode</span>
        </>
      )}
    </button>
  );
}

export default memo(ThemeToggle);
