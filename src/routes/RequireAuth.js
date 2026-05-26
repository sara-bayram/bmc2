import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SkeletonDashboard } from '../components/common/Skeleton';

export function RequireAuth({ children, role }) {
  const { user, role: r, loading } = useAuth();
  const loc = useLocation();
  const token = localStorage.getItem('bmc_token');

  if (loading) {
    return (
      <div className="bmc-page-loading">
        <div className="bmc-page-loading__inner">
          <SkeletonDashboard />
        </div>
      </div>
    );
  }
  if (!token || !user) return <Navigate to="/login" state={{ from: loc }} replace />;

  if (role && r !== role) {
    if (r === 'admin') return <Navigate to="/admin" replace />;
    if (r === 'doctor') return <Navigate to="/doctor" replace />;
    if (r === 'patient') return <Navigate to="/patient" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
}
