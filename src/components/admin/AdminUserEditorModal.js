import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { Button } from '../common/Button';
import { Input, TextArea, Select } from '../common/Input';
import '../common/Field.css';
import '../auth/LoginForm.css';
import './AdminUserEditorModal.css';

function dobInputValue(raw) {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

const emptyPatient = {
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  phone: '',
  date_of_birth: '',
  gender: '',
  address: '',
  is_active: true,
};

function qualificationStringToTags(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const lines = raw.split(/\r?\n/).map((t) => t.trim()).filter(Boolean);
  if (lines.length > 0) return lines;
  return raw.trim() ? [raw.trim()] : [];
}

const emptyDoctor = {
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  phone: '',
  specialization: '',
  qualificationTags: [],
  bio: '',
  research_interests: '',
  profile_image: '',
  approval_status: 'approved',
  is_active: true,
  is_featured: false,
};

export function AdminUserEditorModal({ open, kind, record, onClose, onSaved }) {
  const { showSuccess, showError } = useToast();
  const [form, setForm] = useState(emptyPatient);
  const [qualDraft, setQualDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isEdit = Boolean(record);

  useEffect(() => {
    if (!open) return;
    setError('');
    setQualDraft('');
    if (kind === 'patient') {
      if (record) {
        setForm({
          first_name: record.first_name || '',
          last_name: record.last_name || '',
          email: record.email || '',
          password: '',
          phone: record.phone || '',
          date_of_birth: dobInputValue(record.date_of_birth),
          gender: record.gender || '',
          address: record.address || '',
          is_active: record.is_active !== false,
        });
      } else {
        setForm({ ...emptyPatient });
      }
    } else {
      if (record) {
        setForm({
          first_name: record.first_name || '',
          last_name: record.last_name || '',
          email: record.email || '',
          password: '',
          phone: record.phone || '',
          specialization: record.specialization || '',
          qualificationTags: qualificationStringToTags(record.qualification),
          bio: record.bio || '',
          research_interests: record.research_interests || '',
          profile_image: record.profile_image || '',
          approval_status: record.approval_status || 'pending',
          is_active: record.is_active !== false,
          is_featured: !!record.is_featured,
        });
      } else {
        setForm({ ...emptyDoctor });
      }
    }
  }, [open, kind, record]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (kind === 'patient') {
        const body = {
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          phone: form.phone,
          date_of_birth: form.date_of_birth || null,
          gender: form.gender,
          address: form.address,
          is_active: form.is_active,
        };
        if (!isEdit) {
          if (!form.password.trim()) {
            setError('Password is required for a new patient');
            setBusy(false);
            return;
          }
          body.password = form.password;
          await adminApi.createPatient(body);
        } else {
          if (form.password.trim()) body.password = form.password;
          await adminApi.updatePatient(record._id, body);
        }
      } else {
        const tags = Array.isArray(form.qualificationTags) ? form.qualificationTags : [];
        const body = {
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          phone: form.phone,
          specialization: form.specialization,
          qualification: tags.join('\n'),
          bio: form.bio,
          research_interests: form.research_interests,
          profile_image: form.profile_image,
          approval_status: form.approval_status,
          is_active: form.is_active,
          is_featured: form.is_featured,
        };
        if (!isEdit) {
          if (!form.password.trim()) {
            setError('Password is required for a new doctor');
            setBusy(false);
            return;
          }
          body.password = form.password;
          await adminApi.createDoctor(body);
        } else {
          if (form.password.trim()) body.password = form.password;
          await adminApi.updateDoctor(record._id, body);
        }
      }
      showSuccess(isEdit ? 'User updated.' : 'User created.');
      onSaved();
      onClose();
    } catch (err) {
      const m = err.response?.data?.message || 'Request failed';
      setError(m);
      showError(m);
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  const qualificationTags = kind === 'doctor' && Array.isArray(form.qualificationTags) ? form.qualificationTags : [];

  const title =
    kind === 'patient'
      ? isEdit
        ? 'Edit patient'
        : 'Add patient'
      : isEdit
        ? 'Edit doctor'
        : 'Add doctor';

  return (
    <div className="bmc-admin-editor-root" role="dialog" aria-modal="true" aria-labelledby="bmc-admin-editor-title">
      <button type="button" className="bmc-admin-editor-backdrop" aria-label="Close" onClick={onClose} />
      <div className="bmc-admin-editor">
        <div className="bmc-admin-editor__head">
          <h3 id="bmc-admin-editor-title">{title}</h3>
          <button type="button" className="bmc-admin-editor__close" onClick={onClose}>
            ×
          </button>
        </div>
        <form className="bmc-admin-editor__form" onSubmit={onSubmit}>
          <Input label="First name" value={form.first_name} onChange={(e) => set('first_name', e.target.value)} required />
          <Input label="Last name" value={form.last_name} onChange={(e) => set('last_name', e.target.value)} required />
          <Input label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required />
          <Input
            label={isEdit ? 'New password (optional)' : 'Password'}
            type="password"
            value={form.password}
            onChange={(e) => set('password', e.target.value)}
            autoComplete="new-password"
            required={!isEdit}
          />
          <Input label="Phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} />

          {kind === 'patient' ? (
            <>
              <Input label="Date of birth" type="date" value={form.date_of_birth} onChange={(e) => set('date_of_birth', e.target.value)} />
              <Input label="Gender" value={form.gender} onChange={(e) => set('gender', e.target.value)} />
              <Input label="Address" value={form.address} onChange={(e) => set('address', e.target.value)} />
            </>
          ) : (
            <>
              <Input label="Specialization" value={form.specialization} onChange={(e) => set('specialization', e.target.value)} />
              <label className="bmc-field bmc-qual-tags-field">
                <span className="bmc-field__label">Qualification</span>
                <div className="bmc-qual-tags-box">
                  {qualificationTags.map((tag, i) => (
                    <span key={`${i}-${tag}`} className="bmc-qual-tag">
                      <span className="bmc-qual-tag__text">{tag}</span>
                      <button
                        type="button"
                        className="bmc-qual-tag__remove"
                        aria-label={`Remove qualification: ${tag}`}
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            qualificationTags: (Array.isArray(f.qualificationTags) ? f.qualificationTags : []).filter(
                              (_, j) => j !== i
                            ),
                          }))
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    className="bmc-qual-tags-input"
                    value={qualDraft}
                    onChange={(e) => setQualDraft(e.target.value)}
                    placeholder={qualificationTags.length ? 'Add another…' : 'Type and press Enter'}
                    aria-label="Add qualification"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const t = qualDraft.trim();
                        if (t) {
                          setForm((f) => ({
                            ...f,
                            qualificationTags: [...(Array.isArray(f.qualificationTags) ? f.qualificationTags : []), t],
                          }));
                          setQualDraft('');
                        }
                      } else if (
                        e.key === 'Backspace' &&
                        qualDraft === '' &&
                        (Array.isArray(form.qualificationTags) ? form.qualificationTags : []).length > 0
                      ) {
                        setForm((f) => {
                          const cur = Array.isArray(f.qualificationTags) ? f.qualificationTags : [];
                          return { ...f, qualificationTags: cur.slice(0, -1) };
                        });
                      }
                    }}
                  />
                </div>
              </label>
              <Input
                label="Profile image URL"
                value={form.profile_image}
                onChange={(e) => set('profile_image', e.target.value)}
                placeholder="https://…"
              />
              <TextArea label="Bio" value={form.bio} onChange={(e) => set('bio', e.target.value)} />
              <TextArea label="Research interests" value={form.research_interests} onChange={(e) => set('research_interests', e.target.value)} />
              <Select label="Approval status" value={form.approval_status} onChange={(e) => set('approval_status', e.target.value)}>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </Select>
              <label className="bmc-admin-editor__check">
                <input type="checkbox" checked={form.is_featured} onChange={(e) => set('is_featured', e.target.checked)} />
                <span>Featured on homepage (requires approved, active, image & specialization)</span>
              </label>
            </>
          )}

          <label className="bmc-admin-editor__check">
            <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
            <span>Account active</span>
          </label>

          {error ? <p className="bmc-login-form__error">{error}</p> : null}

          <div className="bmc-admin-editor__foot">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy} loadingLabel="Saving…">
              {isEdit ? 'Save changes' : 'Create account'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
