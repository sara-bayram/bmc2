import React, { useEffect } from 'react';
import { Button } from '../common/Button';
import './ConfirmModal.css';

export function ConfirmModal({
  open,
  title,
  message,
  children,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  busy = false,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="bmc-confirm-modal-root" role="dialog" aria-modal="true" aria-labelledby="bmc-confirm-title">
      <button type="button" className="bmc-confirm-modal-backdrop" aria-label="Close" onClick={onClose} />
      <div className="bmc-confirm-modal">
        <h3 id="bmc-confirm-title" className="bmc-confirm-modal__title">
          {title}
        </h3>
        {children != null ? (
          <div className="bmc-confirm-modal__body">{children}</div>
        ) : message ? (
          <p className="bmc-confirm-modal__message">{message}</p>
        ) : null}
        <div className="bmc-confirm-modal__actions">
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant === 'danger' ? 'danger' : 'primary'}
            loading={busy}
            loadingLabel="Working…"
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
