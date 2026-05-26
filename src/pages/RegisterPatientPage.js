import React from 'react';
import { RegisterPatientForm } from '../components/auth/RegisterPatientForm';
import { MarketingAuthShell } from '../components/layout/MarketingAuthShell';

export function RegisterPatientPage() {
  return (
    <MarketingAuthShell
      kicker="New patient"
      title="Create your account"
      lead="Complete the form below — you will be signed in right after registration."
      brandTagline="Join thousands who book care, message their team, and stay on track — without the paperwork chase."
    >
      <RegisterPatientForm />
    </MarketingAuthShell>
  );
}
