import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { ToastStack } from '../components/common/ToastStack';

const ToastContext = createContext(null);

const MAX_VISIBLE = 5;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const remove = useCallback((id) => {
    setToasts((xs) => xs.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type, message) => {
      const id = ++idRef.current;
      const text = String(message || '').trim() || (type === 'error' ? 'Something went wrong.' : 'Done.');
      setToasts((xs) => [...xs.slice(-(MAX_VISIBLE - 1)), { id, type, message: text }]);
    },
    []
  );

  const showSuccess = useCallback((m) => push('success', m), [push]);
  const showError = useCallback((m) => push('error', m), [push]);

  const value = useMemo(() => ({ showSuccess, showError }), [showSuccess, showError]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastStack toasts={toasts} onDismiss={remove} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
