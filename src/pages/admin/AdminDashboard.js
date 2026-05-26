import React, { useMemo, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { PendingApprovals } from '../../components/admin/PendingApprovals';
import { UserManagement } from '../../components/admin/UserManagement';
import { AdminCalendar } from '../../components/admin/AdminCalendar';
import { ActivityPanel } from '../../components/admin/ActivityPanel';
import { AdminStatsOverview } from '../../components/admin/AdminStatsOverview';
import { Card } from '../../components/common/Card';
import './AdminDashboard.css';

export function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [refreshKey, setRefreshKey] = useState(0);

  const navItems = useMemo(
    () => [
      { label: 'Overview', hint: 'Stats & calendar', onClick: () => setTab('overview'), active: tab === 'overview' },
      { label: 'Doctor approvals', hint: 'Pending staff', onClick: () => setTab('pending'), active: tab === 'pending' },
      { label: 'Users', hint: 'Patients & doctors', onClick: () => setTab('users'), active: tab === 'users' },
      { label: 'Calendar', hint: 'All appointments', onClick: () => setTab('calendar'), active: tab === 'calendar' },
      { label: 'Activity', hint: 'Audit log', onClick: () => setTab('activity'), active: tab === 'activity' },
      // { label: 'Home page', hint: 'Landing content', onClick: () => setTab('landing'), active: tab === 'landing' },
    ],
    [tab]
  );

  return (
    <AppShell
      brand="Administrator"
      title="Administration"
      subtitle="Operate the clinic without accessing private clinical notes."
      navItems={navItems}
    >
      <div className="bmc-admin-panels">
        {tab === 'overview' && (
          <div className="bmc-admin-stack">
            <AdminStatsOverview />
            <Card title="Welcome" subtitle="Administrators never see medical report contents — only operational signals.">
              <p className="bmc-muted">
                Use approvals to onboard doctors, the calendar to spot scheduling pressure, and activity to audit changes. PHI stays
                between patients and their clinicians.
              </p>
            </Card>
            <AdminCalendar />
          </div>
        )}
        {tab === 'pending' && <PendingApprovals onChanged={() => setRefreshKey((k) => k + 1)} />}
        {tab === 'users' && <UserManagement key={refreshKey} />}
        {tab === 'calendar' && <AdminCalendar showRangeControl />}
        {tab === 'activity' && <ActivityPanel />}
       {/* {tab === 'landing' && <LandingContentEditor />} */}
      </div>
    </AppShell>
  );
}
