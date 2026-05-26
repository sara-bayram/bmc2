import React from 'react';
import './EmptyState.css';

export function EmptyState({ title, hint }) {
  return (
    <div className="bmc-empty">
      <p className="bmc-empty__title">{title}</p>
      {hint && <p className="bmc-empty__hint">{hint}</p>}
    </div>
  );
}
