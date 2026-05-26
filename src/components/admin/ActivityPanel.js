import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/adminApi';
import { Card } from '../common/Card';
import { SkeletonBlock } from '../common/Skeleton';
import './ActivityPanel.css';

export function ActivityPanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .activity()
      .then(({ data: d }) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="bmc-act-grid">
        <Card title="Snapshot" subtitle="Loading…">
          <SkeletonBlock lines={6} />
        </Card>
        <Card title="Recent events" subtitle="Loading…">
          <SkeletonBlock lines={8} />
        </Card>
      </div>
    );
  }

  return (
    <div className="bmc-act-grid">
      <Card title="Snapshot" subtitle="High-level counts (no PHI)">
        <div className="bmc-stat-grid">
          {Object.entries(data.counts).map(([k, v]) => (
            <div key={k} className="bmc-stat">
              <span className="bmc-stat__value">{v}</span>
              <span className="bmc-stat__label">{k.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Recent events" subtitle="Audit-style log for administrators">
        <ul className="bmc-act-feed">
          {data.recentActivity.map((row) => (
            <li key={row._id}>
              <span className="bmc-act-time">{new Date(row.createdAt).toLocaleString()}</span>
              <span className="bmc-act-action">{row.action}</span>
              <span className="bmc-act-role">{row.actor_role || '—'}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
