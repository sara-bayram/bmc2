import React from 'react';
import './Card.css';

export function Card({ title, subtitle, actions, children, className = '', ...rest }) {
  return (
    <div className={`bmc-card ${className}`.trim()} {...rest}>
      {(title || subtitle || actions) && (
        <div className={`bmc-card__head ${actions ? 'bmc-card__head--with-actions' : ''}`.trim()}>
          <div className="bmc-card__head-text">
            {title && <h3 className="bmc-card__title">{title}</h3>}
            {subtitle && <p className="bmc-card__sub">{subtitle}</p>}
          </div>
          {actions ? <div className="bmc-card__actions">{actions}</div> : null}
        </div>
      )}
      <div className="bmc-card__body">{children}</div>
    </div>
  );
}
