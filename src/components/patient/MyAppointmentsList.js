import React, { useEffect, useState } from 'react';
import { patientApi } from '../../services/patientApi';
import { Badge } from '../common/Badge';
import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { SkeletonBlock } from '../common/Skeleton';
import './PatientRecords.css';

export function MyAppointmentsList({ refreshKey }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    patientApi
      .appointments()
      .then(({ data }) => setList(data))
      .finally(() => setLoading(false));
  }, [refreshKey]);

  if (loading) {
    return (
      <Card title="My appointments" subtitle="Status updates are emailed to you">
        <SkeletonBlock lines={5} />
      </Card>
    );
  }

  return (
    <Card title="My appointments" subtitle="Status updates are emailed to you">
      {list.length === 0 ? (
        <EmptyState title="No appointments yet" hint="Book a visit from the directory." />
      ) : (
        <ul className="bmc-appt-list">
          {list.map((a) => (
            <li key={a._id}>
              <div>
                <strong>
                  Dr. {a.doctor_id?.first_name} {a.doctor_id?.last_name}
                </strong>
                <div className="bmc-appt-meta">
                  {new Date(a.appointment_date).toLocaleDateString()} at {a.appointment_time}
                </div>
                {a.reason && <div className="bmc-appt-reason">{a.reason}</div>}
              </div>
              <Badge status={a.status}>{a.status}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
