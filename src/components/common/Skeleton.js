import React from 'react';
import './Skeleton.css';

export function SkeletonLine({ width = '100%', className = '' }) {
  return <div className={`bmc-skel-line ${className}`.trim()} style={{ width }} />;
}

export function SkeletonBlock({ lines = 3, className = '' }) {
  return (
    <div className={`bmc-skel-block ${className}`.trim()}>
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonLine key={i} width={i === lines - 1 ? '72%' : '100%'} />
      ))}
    </div>
  );
}

export function SkeletonCard({ title = true }) {
  return (
    <div className="bmc-skel-card">
      {title && <SkeletonLine width="40%" />}
      <SkeletonBlock lines={4} />
    </div>
  );
}

/** Full dashboard placeholder while session or lists load */
export function SkeletonDashboard() {
  return (
    <div className="bmc-skel-dashboard">
      <SkeletonCard />
      <SkeletonCard />
      <div className="bmc-skel-row">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 4 }) {
  return (
    <div className="bmc-skel-table">
      <div className="bmc-skel-table__head">
        <SkeletonLine width="20%" />
        <SkeletonLine width="30%" />
        <SkeletonLine width="15%" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="bmc-skel-table__row">
          <SkeletonLine width="22%" />
          <SkeletonLine width="34%" />
          <SkeletonLine width="18%" />
        </div>
      ))}
    </div>
  );
}
