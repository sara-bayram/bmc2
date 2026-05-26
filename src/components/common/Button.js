import React from 'react';
import './Button.css';

export function Button({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  disabled,
  loading = false,
  loadingLabel,
  ...rest
}) {
  const isBusy = Boolean(loading);
  const label = isBusy && loadingLabel ? loadingLabel : children;
  return (
    <button
      type={type}
      className={`bmc-btn bmc-btn--${variant} ${isBusy ? 'bmc-btn--busy' : ''} ${className}`.trim()}
      disabled={disabled || isBusy}
      aria-busy={isBusy}
      aria-disabled={disabled || isBusy}
      {...rest}
    >
      {isBusy && <span className="bmc-btn__spinner" aria-hidden />}
      <span className="bmc-btn__text">{label}</span>
    </button>
  );
}
