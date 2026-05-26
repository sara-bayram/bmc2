import React from 'react';
import { NavLink } from 'react-router-dom';
import './SidebarNav.css';

export function SidebarNav({ items, brand }) {
  return (
    <aside className="bmc-sidebar">
      <div className="bmc-sidebar__brand">
        <span className="bmc-sidebar__mark">BMC</span>
        <span className="bmc-sidebar__brand-text">{brand}</span>
      </div>
      <nav className="bmc-sidebar__nav">
        {items.map((item) =>
          item.onClick ? (
            <button
              key={item.label}
              type="button"
              className={`bmc-side-link ${item.active ? 'is-active' : ''}`}
              onClick={item.onClick}
            >
              <span className="bmc-side-link__label">{item.label}</span>
              {item.hint && <span className="bmc-side-link__hint">{item.hint}</span>}
            </button>
          ) : (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `bmc-side-link ${isActive ? 'is-active' : ''}`}>
              <span className="bmc-side-link__label">{item.label}</span>
              {item.hint && <span className="bmc-side-link__hint">{item.hint}</span>}
            </NavLink>
          )
        )}
      </nav>
    </aside>
  );
}
