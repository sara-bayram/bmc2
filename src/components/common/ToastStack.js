import React, { useEffect } from 'react';
import './ToastStack.css';

const AUTO_DISMISS_MS = 4500;

function ToastItem({ id, type, message, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [id, onDismiss]);

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`bmc-toast bmc-toast--${type}`}
    >
      <span className="bmc-toast__icon" aria-hidden>
        {type === 'success' ? '✓' : '!'}
      </span>
      <p className="bmc-toast__msg">{message}</p>
      <button type="button" className="bmc-toast__close" onClick={() => onDismiss(id)} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}

export function ToastStack({ toasts, onDismiss }) {
  return (
    <div className="bmc-toast-region" aria-live="polite" aria-relevant="additions text">
      {toasts.map((t) => (
        <ToastItem key={t.id} id={t.id} type={t.type} message={t.message} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
