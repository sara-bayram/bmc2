import React from 'react';
import { RegisterDoctorForm } from '../components/auth/RegisterDoctorForm';
import { MarketingAuthShell } from '../components/layout/MarketingAuthShell';

export function RegisterDoctorPage() {
  return (
    <MarketingAuthShell
      kicker="For clinicians"
      title="Physician application"
      lead="Tell us about your practice. An administrator approves every account before the doctor portal opens."
      brandTagline="Partner with a platform built for clear handoffs, secure records, and schedules that respect your time."
    >
      <RegisterDoctorForm />
    </MarketingAuthShell>
  );
}
