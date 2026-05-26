import React from 'react';
import './UserInitialsAvatar.css';

export function userDisplayInitials(firstName, lastName) {
  const a = (firstName || '').trim().charAt(0);
  const b = (lastName || '').trim().charAt(0);
  const s = `${a}${b}`.toUpperCase();
  return s || '?';
}

export function UserInitialsAvatar({ firstName, lastName, size = 'md', className = '', ...rest }) {
  const initials = userDisplayInitials(firstName, lastName);
  return (
    <span
      className={`bmc-user-initials-avatar bmc-user-initials-avatar--${size} ${className}`.trim()}
      {...rest}
    >
      {initials}
    </span>
  );
}
