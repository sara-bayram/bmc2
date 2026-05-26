import React, { useEffect, useState } from 'react';
import { patientApi } from '../../services/patientApi';
import { useToast } from '../../context/ToastContext';
import { downloadBlob } from '../../utils/downloadBlob';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { SkeletonBlock } from '../common/Skeleton';
import './PatientRecords.css';

export function PatientRecords({ refreshKey }) {
  const { showSuccess, showError } = useToast();
  const [reports, setReports] = useState([]);
  const [rx, setRx] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pdfBusy, setPdfBusy] = useState(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([patientApi.reports(), patientApi.prescriptions()])
      .then(([r1, r2]) => {
        setReports(r1.data);
        setRx(r2.data);
      })
      .finally(() => setLoading(false));
  }, [refreshKey]);

  async function dlReport(id) {
    setPdfBusy(`r:${id}`);
    try {
      const res = await patientApi.downloadReportPdf(id);
      downloadBlob(res.data, `bmc-report-${id}.pdf`);
      showSuccess('Report download started.');
    } catch {
      showError('Could not download report PDF.');
    } finally {
      setPdfBusy(null);
    }
  }

  async function dlRx(id) {
    setPdfBusy(`x:${id}`);
    try {
      const res = await patientApi.downloadPrescriptionPdf(id);
      downloadBlob(res.data, `bmc-prescription-${id}.pdf`);
      showSuccess('Prescription download started.');
    } catch {
      showError('Could not download prescription PDF.');
    } finally {
      setPdfBusy(null);
    }
  }

  if (loading) {
    return (
      <div className="bmc-rec-grid">
        <Card title="Medical reports" subtitle="Private to you and your care team">
          <SkeletonBlock lines={4} />
        </Card>
        <Card title="Prescriptions" subtitle="Download PDF copies">
          <SkeletonBlock lines={4} />
        </Card>
      </div>
    );
  }

  return (
    <div className="bmc-rec-grid">
      <Card title="Medical reports" subtitle="Private to you and your care team">
        {reports.length === 0 ? (
          <EmptyState title="No reports yet" />
        ) : (
          <ul className="bmc-rec-list">
            {reports.map((r) => (
              <li key={r._id}>
                <div>
                  <strong>
                    Visit with Dr. {r.doctor_id?.first_name} {r.doctor_id?.last_name}
                  </strong>
                  <div className="bmc-rec-meta">{new Date(r.createdAt).toLocaleString()}</div>
                  <p className="bmc-rec-snippet">{r.diagnosis_notes?.slice(0, 120) || '—'}…</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  loading={pdfBusy === `r:${r._id}`}
                  loadingLabel="Preparing PDF…"
                  onClick={() => dlReport(r._id)}
                >
                  Download PDF
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Prescriptions" subtitle="Download PDF copies">
        {rx.length === 0 ? (
          <EmptyState title="No prescriptions yet" />
        ) : (
          <ul className="bmc-rec-list">
            {rx.map((p) => (
              <li key={p._id}>
                <div>
                  <strong>Prescription</strong>
                  <div className="bmc-rec-meta">{new Date(p.createdAt).toLocaleString()}</div>
                  <p className="bmc-rec-snippet">{p.prescription_text?.slice(0, 120)}…</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  loading={pdfBusy === `x:${p._id}`}
                  loadingLabel="Downloading…"
                  onClick={() => dlRx(p._id)}
                >
                  Download PDF
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
