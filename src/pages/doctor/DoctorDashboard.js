import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { DoctorWorkspace } from '../../components/doctor/DoctorWorkspace';
import { DoctorCalendar } from '../../components/doctor/DoctorCalendar';

export function DoctorDashboard() {
  const location = useLocation();
  const [tab, setTab] = useState('workspace');

  useEffect(() => {
    const main = location.state?.doctorDashboardTab;
    if (main === 'calendar' || main === 'workspace') setTab(main);
  }, [location.state, location.key]);

  const navItems = useMemo(
    () => [
      {
        label: 'Practice workspace',
        hint: 'Profile, schedule, visits',
        onClick: () => setTab('workspace'),
        active: tab === 'workspace',
      },
      {
        label: 'Calendar',
        hint: 'Bookings by day',
        onClick: () => setTab('calendar'),
        active: tab === 'calendar',
      },
    ],
    [tab]
  );

  return (
    <AppShell
      brand="Doctor"
      title="Doctor portal"
      subtitle="Manage your practice, appointments, and clinical documentation."
      navItems={navItems}
    >
      {tab === 'workspace' && <DoctorWorkspace />}
      {tab === 'calendar' && <DoctorCalendar />}
    </AppShell>
  );
}
