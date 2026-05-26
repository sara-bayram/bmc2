import React from 'react';
import './Spinner.css';

export function Spinner({ label }) {
  return (
    <div className="bmc-spinner-wrap" role="status">
      <div className="bmc-spinner" />
      {label && <p className="bmc-spinner__label">{label}</p>}
    </div>
  );
}
