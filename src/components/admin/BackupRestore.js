import React, { useState } from 'react';
import { adminApi } from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import './BackupRestore.css';

export function BackupRestore() {
  const { showSuccess, showError } = useToast();
  const [msg, setMsg] = useState('');
  const [backupBusy, setBackupBusy] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);

  async function runBackup() {
    setBackupBusy(true);
    setMsg('');
    try {
      const { data } = await adminApi.backup();
      const text = `Backup saved: ${data.filename}. Download from server path ${data.path} or use API.`;
      setMsg(text);
      showSuccess(text);
    } catch (e) {
      const m = e.response?.data?.message || 'Backup failed';
      setMsg(m);
      showError(m);
    } finally {
      setBackupBusy(false);
    }
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreBusy(true);
    setMsg('');
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      await adminApi.restore(json);
      const text = 'Restore completed. Refresh pages and re-login if needed.';
      setMsg(text);
      showSuccess(text);
    } catch (err) {
      const m = err.response?.data?.message || 'Restore failed — check JSON file';
      setMsg(m);
      showError(m);
    } finally {
      setRestoreBusy(false);
      e.target.value = '';
    }
  }

  const anyBusy = backupBusy || restoreBusy;

  return (
    <Card
      title="Database backup & restore"
      subtitle="Admin only. Restore replaces collections — use with care in production."
    >
      <p className="bmc-muted">
        Backup creates a JSON snapshot on the server under <code>uploads/backups</code>. For a local copy, you can also call{' '}
        <code>POST /api/admin/backup</code> and read the response.
      </p>
      <div className="bmc-backup-actions">
        <Button type="button" loading={backupBusy} loadingLabel="Creating backup…" onClick={runBackup} disabled={restoreBusy}>
          Run backup now
        </Button>
        <label className={`bmc-file-label ${restoreBusy ? 'is-busy' : ''}`}>
          <input type="file" accept="application/json" onChange={onFile} disabled={anyBusy} />
          {restoreBusy ? 'Restoring database…' : 'Restore from JSON file'}
        </label>
      </div>
      {msg && <p className="bmc-backup-msg">{msg}</p>}
    </Card>
  );
}
