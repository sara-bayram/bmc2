import React from 'react';
import './Badge.css';

const map = {
  pending: 'warn',
  confirmed: 'ok',
  rejected: 'bad',
  completed: 'neutral',
  cancelled: 'neutral',
  approved: 'ok',
};

export function Badge({ children, status }) {
  const v = map[status] || 'neutral';
  return <span className={`bmc-badge bmc-badge--${v}`}>{children}</span>;
}
