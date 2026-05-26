import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ThemeToggle } from './ThemeToggle';
import { UserInitialsAvatar } from '../common/UserInitialsAvatar';
import './TopBar.css';

export function TopBar({ title, subtitle }) {
  const { user, role, logout } = useAuth();
  const { showSuccess } = useToast();
  return (
    <header className="bmc-topbar">
      <div>
        <h1 className="bmc-topbar__title">{title}</h1>
        {subtitle && <p className="bmc-topbar__sub">{subtitle}</p>}
      </div>
      <div className="bmc-topbar__actions">
        <ThemeToggle />
        {user && (
          <>
            <div className="bmc-topbar__user-wrap">
              <UserInitialsAvatar
                firstName={user.first_name}
                lastName={user.last_name}
                size="sm"
                aria-hidden
              />
              <span className="bmc-topbar__user">
                {user.first_name} {user.last_name}
                <span className="bmc-topbar__role">{role}</span>
              </span>
            </div>
            <Link
              to="/"
              className="bmc-topbar__link"
              onClick={() => {
                showSuccess('Signed out.');
                logout();
              }}
            >
              Sign out
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
