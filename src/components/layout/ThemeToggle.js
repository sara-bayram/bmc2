import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import './ThemeToggle.css';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" className="bmc-theme-toggle" onClick={toggleTheme} title="Toggle theme">
      <span className="bmc-theme-toggle__icon">{theme === 'dark' ? '☀' : '☾'}</span>
      <span className="bmc-theme-toggle__text">{theme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  );
}
