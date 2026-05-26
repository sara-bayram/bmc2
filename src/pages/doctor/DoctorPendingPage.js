import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { ThemeToggle } from '../../components/layout/ThemeToggle';
import { MainBackdrop } from '../../components/layout/MainBackdrop';
import '../AuthPages.css';

export function DoctorPendingPage() {
  const { user, logout } = useAuth();
  const { showSuccess } = useToast();
  const st = user?.approval_status;

  return (
    <div className="bmc-pending-shell">
      <MainBackdrop />
      <div className="bmc-pending-shell__content">
        <div className="bmc-auth-page">
          <div className="bmc-auth-page__bar" style={{ maxWidth: 560 }}>
            <Link to="/" className="bmc-auth-brand">
              BMC
            </Link>
            <ThemeToggle />
          </div>
          <div className="bmc-auth-card" style={{ maxWidth: 560 }}>
            <h1>Application status</h1>
            <p className="bmc-auth-sub">
              {st === 'pending' && 'Your physician profile is waiting for an administrator to approve it.'}
              {st === 'rejected' && 'Your application was not approved. Please contact the clinic if you believe this is an error.'}
            </p>
            <Card title="Account">
              <p>
                Dr. {user?.first_name} {user?.last_name} — {user?.email}
              </p>
              <p className="bmc-muted">Status: {st}</p>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  showSuccess('Signed out.');
                  logout();
                }}
              >
                Sign out
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
