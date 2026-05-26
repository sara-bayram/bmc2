import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Spinner } from '../../components/common/Spinner';
import { DoctorDashboard } from './DoctorDashboard';
import { DoctorDaySchedulePage } from './DoctorDaySchedulePage';
import { DoctorPendingPage } from './DoctorPendingPage';

export function DoctorGate() {
  const { user, role, loading } = useAuth();

  if (loading) return <Spinner label="Loading…" />;
  if (role !== 'doctor' || !user) return <Navigate to="/login" replace />;

  if (user.approval_status !== 'approved' || user.is_active === false) {
    return <DoctorPendingPage />;
  }

  return (
    <Routes>
      <Route path="schedule/:weekday" element={<DoctorDaySchedulePage />} />
      <Route path="*" element={<DoctorDashboard />} />
    </Routes>
  );
}
