import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { LoginForm } from '../components/auth/LoginForm';
import { MarketingAuthShell } from '../components/layout/MarketingAuthShell';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const loc = useLocation();
  const { showError } = useToast();
  const hinted = useRef(false);

  useEffect(() => {
    if (hinted.current || !loc.state?.from) return;
    hinted.current = true;
    showError('Please sign in to continue.');
  }, [loc.state, showError]);

  return (
    <MarketingAuthShell
      kicker="Account access"
      title="Log in"
      lead="Log in to your account. We send you to the right dashboard automatically."
      brandTagline="Empowering healthcare, one visit at a time — your health, your records, your control."
    >
      <LoginForm />
    </MarketingAuthShell>
  );
}
