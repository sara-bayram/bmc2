import React from 'react';
import './Field.css';

export function Input({ label, id, className = '', ...rest }) {
  const nid = id || rest.name;
  return (
    <label className={`bmc-field ${className}`.trim()}>
      {label && <span className="bmc-field__label">{label}</span>}
      <input className="bmc-field__input" id={nid} {...rest} />
    </label>
  );
}

export function TextArea({ label, id, className = '', ...rest }) {
  const nid = id || rest.name;
  return (
    <label className={`bmc-field ${className}`.trim()}>
      {label && <span className="bmc-field__label">{label}</span>}
      <textarea className="bmc-field__input bmc-field__textarea" id={nid} rows={4} {...rest} />
    </label>
  );
}

export function Select({ label, id, children, className = '', ...rest }) {
  const nid = id || rest.name;
  return (
    <label className={`bmc-field ${className}`.trim()}>
      {label && <span className="bmc-field__label">{label}</span>}
      <select className="bmc-field__input" id={nid} {...rest}>
        {children}
      </select>
    </label>
  );
}
