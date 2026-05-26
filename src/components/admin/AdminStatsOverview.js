import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { Card } from '../common/Card';
import { SkeletonLine } from '../common/Skeleton';
import './AdminStatsOverview.css';

function StatTile({ label, value, hint }) {
  return (
    <div className="bmc-admin-stat-tile">
      <span className="bmc-admin-stat-tile__label">{label}</span>
      <span className="bmc-admin-stat-tile__value">{value}</span>
      {hint && <span className="bmc-admin-stat-tile__hint">{hint}</span>}
    </div>
  );
}

export function AdminStatsOverview() {
  const { showError } = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    setError('');
    adminApi
      .stats()
      .then(({ data: d }) => {
        if (!cancel) setData(d);
      })
      .catch((e) => {
        if (!cancel) {
          const m = e.response?.data?.message || 'Could not load statistics';
          setError(m);
          showError(m);
        }
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, [showError]);

  if (loading) {
    return (
      <Card title="Clinic overview" subtitle="Loading operational metrics…">
        <SkeletonLine wide />
        <SkeletonLine />
        <SkeletonLine wide />
      </Card>
    );
  }

  if (error) {
    return (
      <Card title="Clinic overview" subtitle="Statistics">
        <p className="bmc-admin-stats__error">{error}</p>
      </Card>
    );
  }

  const c = data?.counts || {};
  const status = c.appointmentsByStatus || {};
  const statusHint = Object.keys(status).length
    ? ['pending', 'confirmed', 'completed', 'rejected', 'cancelled']
        .filter((k) => status[k])
        .map((k) => `${k}: ${status[k]}`)
        .join(' · ')
    : null;

  const leader = data?.topDoctor;
  const top3 = data?.topThreeForChart || [];
  const maxV = data?.maxVisitsForChart || 1;
  const specs = data?.topSpecializations || [];
  const maxSpec = specs.length ? Math.max(...specs.map((s) => s.appointment_count), 1) : 1;
  const wanted = data?.mostWantedField;

  return (
    <div className="bmc-admin-stats">
      <Card title="Clinic overview" subtitle="Bookings, staff headcount, and where demand concentrates.">
        <div className="bmc-admin-stats__tiles">
          <StatTile label="Total bookings" value={c.appointments ?? '—'} hint={statusHint || 'Appointments in the system'} />
          <StatTile label="Patients" value={c.patients ?? '—'} />
          <StatTile
            label="Doctors (approved)"
            value={c.doctorsApproved ?? '—'}
            hint={
              (c.doctorsPending || c.doctorsRejected) &&
              `Pending: ${c.doctorsPending ?? 0} · Rejected: ${c.doctorsRejected ?? 0}`
            }
          />
        </div>
      </Card>

      <div className="bmc-admin-stats__row">
        <Card
          className="bmc-admin-stats__leader"
          title="Most visits"
          subtitle="Doctor with the highest number of scheduled appointments (all statuses)."
        >
          {leader && leader.visits > 0 ? (
            <div className="bmc-admin-stats__leader-card">
              <div className="bmc-admin-stats__leader-badge">{leader.visits}</div>
              <div>
                <p className="bmc-admin-stats__leader-name">
                  {leader.first_name} {leader.last_name}
                </p>
                <p className="bmc-admin-stats__leader-meta">{leader.specialization || 'Specialization not set'}</p>
              </div>
            </div>
          ) : (
            <p className="bmc-muted">No appointment data yet. Bookings will appear here once patients schedule visits.</p>
          )}
        </Card>

        <Card title="Top 3 by visits" subtitle="Relative volume of appointments per doctor.">
          {top3.length === 0 || top3.every((d) => !d.visits) ? (
            <p className="bmc-muted">Not enough data for a chart.</p>
          ) : (
            <div className="bmc-admin-stats__chart" role="img" aria-label="Bar chart of top three doctors by visit count">
              {top3.map((d, i) => {
                const pct = Math.round((d.visits / maxV) * 100);
                return (
                  <div key={d.doctor_id || i} className="bmc-admin-stats__bar-row">
                    <div className="bmc-admin-stats__bar-label">
                      <span className="bmc-admin-stats__bar-rank">{i + 1}</span>
                      <span>
                        {d.first_name} {d.last_name}
                      </span>
                    </div>
                    <div className="bmc-admin-stats__bar-track">
                      <div className="bmc-admin-stats__bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="bmc-admin-stats__bar-count">{d.visits}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Card
        title="Most wanted fields"
        subtitle="Specializations ranked by total appointments booked with doctors in each field."
      >
        {wanted ? (
          <p className="bmc-admin-stats__wanted-lead">
            <strong>{wanted.specialization}</strong> leads with <strong>{wanted.appointment_count}</strong> booking
            {wanted.appointment_count === 1 ? '' : 's'}.
          </p>
        ) : (
          <p className="bmc-muted">No specialization demand data yet.</p>
        )}
        {specs.length > 0 && (
          <div className="bmc-admin-stats__spec-list">
            {specs.map((s) => (
              <div key={s.specialization} className="bmc-admin-stats__spec-row">
                <span className="bmc-admin-stats__spec-name">{s.specialization}</span>
                <div className="bmc-admin-stats__spec-track">
                  <div
                    className="bmc-admin-stats__spec-fill"
                    style={{ width: `${Math.round((s.appointment_count / maxSpec) * 100)}%` }}
                  />
                </div>
                <span className="bmc-admin-stats__spec-n">{s.appointment_count}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
