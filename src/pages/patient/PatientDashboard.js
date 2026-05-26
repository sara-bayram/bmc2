import React, { useEffect, useMemo, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { DoctorsBrowser } from '../../components/patient/DoctorsBrowser';
import { AppointmentBooking } from '../../components/patient/AppointmentBooking';
import { MyAppointmentsList } from '../../components/patient/MyAppointmentsList';
import { PatientRecords } from '../../components/patient/PatientRecords';
import { PatientProfileCard } from '../../components/patient/PatientProfileCard';
import { useToast } from '../../context/ToastContext';

const LANDING_BOOKING_STORAGE_KEY = 'bmc_landing_booking';

export function PatientDashboard() {
  const { showSuccess } = useToast();
  const [tab, setTab] = useState('directory');
  const [pickDoctor, setPickDoctor] = useState(null);
  const [apptKey, setApptKey] = useState(0);
  const [directorySeed, setDirectorySeed] = useState(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(LANDING_BOOKING_STORAGE_KEY);
      if (!raw) return;
      sessionStorage.removeItem(LANDING_BOOKING_STORAGE_KEY);
      const o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return;
      const specialty = typeof o.specialty === 'string' ? o.specialty.trim() : '';
      const search = typeof o.name === 'string' ? o.name.trim() : '';
      const locationLabel = typeof o.locationLabel === 'string' ? o.locationLabel.trim() : '';
      setDirectorySeed({ specialty, search, key: Date.now() });
      setTab('directory');
      if (locationLabel) {
        showSuccess(`Preferred site: ${locationLabel}. Find a clinician below.`);
      } else if (specialty || search) {
        showSuccess('Your selections are applied below — pick a doctor to book.');
      }
    } catch {
      sessionStorage.removeItem(LANDING_BOOKING_STORAGE_KEY);
    }
  }, [showSuccess]);

  const navItems = useMemo(
    () => [
      { label: 'Directory', hint: 'Find doctors', onClick: () => setTab('directory'), active: tab === 'directory' },
      { label: 'Book', hint: 'Request visit', onClick: () => setTab('book'), active: tab === 'book' },
      { label: 'Appointments', hint: 'Your schedule', onClick: () => setTab('appointments'), active: tab === 'appointments' },
      { label: 'Records', hint: 'Reports & Rx', onClick: () => setTab('records'), active: tab === 'records' },
      { label: 'Profile', hint: 'Your details', onClick: () => setTab('profile'), active: tab === 'profile' },
    ],
    [tab]
  );

  return (
    <AppShell
      brand="Patient"
      title="Patient portal"
      subtitle="Book care, follow your clinicians, and keep your documents in one place."
      navItems={navItems}
    >
      {tab === 'directory' && (
        <DoctorsBrowser
          key={directorySeed?.key}
          initialSpecialty={directorySeed?.specialty || ''}
          initialSearch={directorySeed?.search || ''}
          onPickDoctor={(d) => {
            setPickDoctor(d);
            setTab('book');
          }}
        />
      )}
      {tab === 'book' && (
        <AppointmentBooking
          doctor={pickDoctor}
          onBooked={() => {
            setApptKey((k) => k + 1);
            setTab('appointments');
          }}
        />
      )}
      {tab === 'appointments' && <MyAppointmentsList refreshKey={apptKey} />}
      {tab === 'records' && <PatientRecords refreshKey={apptKey} />}
      {tab === 'profile' && <PatientProfileCard />}
    </AppShell>
  );
}
