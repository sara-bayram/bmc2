import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { patientApi } from '../../services/patientApi';
import { useToast } from '../../context/ToastContext';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { Input } from '../common/Input';
import { UserInitialsAvatar } from '../common/UserInitialsAvatar';
import './PatientProfileCard.css';

export function PatientProfileCard() {
  const { user, refresh } = useAuth();
  const { showSuccess, showError } = useToast();
  const [form, setForm] = useState({
    phone: user?.phone || '',
    gender: user?.gender || '',
    address: user?.address || '',
    date_of_birth: user?.date_of_birth ? String(user.date_of_birth).slice(0, 10) : '',
  });
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  async function save(e) {
    e.preventDefault();
    setMsg('');
    setSaving(true);
    try {
      await patientApi.updateProfile({
        ...form,
        date_of_birth: form.date_of_birth || undefined,
      });
      await refresh();
      setMsg('Saved.');
      showSuccess('Profile saved.');
    } catch (err) {
      const m = err.response?.data?.message || 'Could not save profile';
      setMsg(m);
      showError(m);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="Your profile" subtitle="Contact details and demographics">
      <form onSubmit={save}>
        <div className="bmc-patient-profile__identity">
          <UserInitialsAvatar
            firstName={user?.first_name}
            lastName={user?.last_name}
            size="lg"
            aria-hidden
          />
          <p className="bmc-patient-profile__identity-text">
            <strong>
              {user?.first_name} {user?.last_name}
            </strong>{' '}
            — {user?.email}
          </p>
        </div>
        <Input label="Phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
        <Input
          label="Date of birth"
          type="date"
          value={form.date_of_birth}
          onChange={(e) => setForm((f) => ({ ...f, date_of_birth: e.target.value }))}
        />
        <Input label="Gender" value={form.gender} onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))} />
        <Input label="Address" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
        {msg && <p style={{ color: 'var(--muted)' }}>{msg}</p>}
        <Button type="submit" loading={saving} loadingLabel="Saving changes…">
          Save changes
        </Button>
      </form>
    </Card>
  );
}
