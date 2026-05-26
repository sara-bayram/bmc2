import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { SkeletonTable } from '../common/Skeleton';
import { ConfirmModal } from './ConfirmModal';
import { AdminUserEditorModal } from './AdminUserEditorModal';
import './UserManagement.css';

function doctorDisplayInitials(firstName, lastName) {
  const a = (firstName && String(firstName).trim()[0]) || '';
  const b = (lastName && String(lastName).trim()[0]) || '';
  const initials = `${a}${b}`.toUpperCase();
  return initials || '?';
}

function trimImageUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw.trim();
}

function isUsableImageUrl(s) {
  if (!s) return false;
  if (s.startsWith('https://') || s.startsWith('http://') || s.startsWith('/') || s.startsWith('data:')) return true;
  return false;
}

export function UserManagement() {
  const { showSuccess, showError } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(null);
  const [featuredBusy, setFeaturedBusy] = useState(null);
  const [doctorsErr, setDoctorsErr] = useState('');
  const [doctorPendingBusy, setDoctorPendingBusy] = useState(null);
  const [doctorPendingKind, setDoctorPendingKind] = useState(null);
  const [editor, setEditor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);

  useEffect(() => {
    if (!avatarPreview) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setAvatarPreview(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [avatarPreview]);

  async function load() {
    setLoading(true);
    try {
      const { data: d } = await adminApi.users();
      setData(d);
    } catch (e) {
      showError(e.response?.data?.message || 'Could not load users');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggle(type, id, is_active) {
    const key = `${type}:${id}`;
    setToggling(key);
    try {
      await adminApi.setUserActive(type, id, is_active);
      await load();
      showSuccess('Account status updated.');
    } catch (e) {
      showError(e.response?.data?.message || 'Could not update account');
    } finally {
      setToggling(null);
    }
  }

  async function toggleDoctorFeatured(d, is_featured) {
    setDoctorsErr('');
    setFeaturedBusy(d._id);
    try {
      await adminApi.setDoctorFeatured(d._id, is_featured);
      await load();
      showSuccess('Featured status updated.');
    } catch (e) {
      const m = e.response?.data?.message || 'Could not update featured status';
      setDoctorsErr(m);
      showError(m);
    } finally {
      setFeaturedBusy(null);
    }
  }

  async function approvePendingDoctor(id) {
    setDoctorsErr('');
    setDoctorPendingBusy(id);
    setDoctorPendingKind('approve');
    try {
      await adminApi.approveDoctor(id, {});
      await load();
      showSuccess('Doctor approved.');
    } catch (e) {
      const m = e.response?.data?.message || 'Could not approve';
      setDoctorsErr(m);
      showError(m);
    } finally {
      setDoctorPendingBusy(null);
      setDoctorPendingKind(null);
    }
  }

  async function rejectPendingDoctor(id) {
    setDoctorsErr('');
    setDoctorPendingBusy(id);
    setDoctorPendingKind('reject');
    try {
      await adminApi.rejectDoctor(id);
      await load();
      showSuccess('Application rejected.');
    } catch (e) {
      const m = e.response?.data?.message || 'Could not reject';
      setDoctorsErr(m);
      showError(m);
    } finally {
      setDoctorPendingBusy(null);
      setDoctorPendingKind(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      if (deleteTarget.kind === 'patient') {
        await adminApi.deletePatient(deleteTarget.id);
      } else {
        await adminApi.deleteDoctor(deleteTarget.id);
      }
      setDeleteTarget(null);
      await load();
      showSuccess('User deleted.');
    } catch (e) {
      const m = e.response?.data?.message || 'Delete failed';
      showError(m);
      setDeleteTarget((t) => (t ? { ...t, error: m } : null));
    } finally {
      setDeleteBusy(false);
    }
  }

  if (loading || !data) {
    return (
      <div className="bmc-user-grid">
        <Card title="Patients" subtitle="Activate or deactivate accounts">
          <SkeletonTable rows={5} />
        </Card>
        <Card title="Doctors" subtitle="Includes pending and approved">
          <SkeletonTable rows={5} />
        </Card>
      </div>
    );
  }

  return (
    <div className="bmc-user-grid">
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={deleteTarget?.kind === 'patient' ? 'Delete patient?' : 'Delete doctor?'}
        message={
          deleteTarget?.error
            ? deleteTarget.error
            : deleteTarget
              ? `This will permanently remove ${deleteTarget.name} and related appointments and clinical records tied to this account. This cannot be undone.`
              : ''
        }
        confirmLabel="Delete"
        variant="danger"
        busy={deleteBusy}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      {editor ? (
        <AdminUserEditorModal
          open
          kind={editor.kind}
          record={editor.record}
          onClose={() => setEditor(null)}
          onSaved={load}
        />
      ) : null}

      {avatarPreview ? (
        <div className="bmc-doc-photo-modal-root" role="dialog" aria-modal="true" aria-labelledby="bmc-doc-photo-title">
          <button
            type="button"
            className="bmc-doc-photo-modal-backdrop"
            aria-label="Close preview"
            onClick={() => setAvatarPreview(null)}
          />
          <div className="bmc-doc-photo-modal">
            <h3 id="bmc-doc-photo-title" className="bmc-doc-photo-modal__title">
              {avatarPreview.label}
            </h3>
            <div className="bmc-doc-photo-modal__frame">
              <img src={avatarPreview.url} alt={avatarPreview.label} className="bmc-doc-photo-modal__img" />
            </div>
            <div className="bmc-doc-photo-modal__foot">
              <a
                className="bmc-doc-photo-modal__link"
                href={avatarPreview.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in new tab
              </a>
              <Button type="button" variant="ghost" onClick={() => setAvatarPreview(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <Card
        title="Patients"
        subtitle="Add, edit, or remove patient accounts"
        actions={
          <Button type="button" variant="ghost" onClick={() => setEditor({ kind: 'patient', record: null })}>
            Add patient
          </Button>
        }
      >
        <div className="bmc-table-wrap">
          <table className="bmc-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Status</th>
                <th className="bmc-table__actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.patients.map((p) => (
                <tr key={p._id}>
                  <td>
                    {p.first_name} {p.last_name}
                  </td>
                  <td>{p.email}</td>
                  <td>
                    <span
                      className={
                        p.is_active === false
                          ? 'bmc-status-pill bmc-status-pill--negative'
                          : 'bmc-status-pill bmc-status-pill--positive'
                      }
                    >
                      {p.is_active === false ? 'Inactive' : 'Active'}
                    </span>
                  </td>
                  <td className="bmc-table__actions">
                    <div className="bmc-user-actions">
                      <Button type="button" variant="ghost" onClick={() => setEditor({ kind: 'patient', record: p })}>
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="bmc-user-actions__danger"
                        onClick={() =>
                          setDeleteTarget({
                            kind: 'patient',
                            id: p._id,
                            name: `${p.first_name} ${p.last_name}`.trim() || p.email,
                          })
                        }
                      >
                        Delete
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className={p.is_active === false ? undefined : 'bmc-user-actions__deactivate'}
                        loading={toggling === `patient:${p._id}`}
                        loadingLabel={p.is_active === false ? 'Activating…' : 'Deactivating…'}
                        onClick={() => toggle('patient', p._id, p.is_active === false)}
                      >
                        {p.is_active === false ? 'Activate' : 'Deactivate'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card
        title="Doctors"
        subtitle="Includes pending and approved"
        actions={
          <Button type="button" variant="ghost" onClick={() => setEditor({ kind: 'doctor', record: null })}>
            Add doctor
          </Button>
        }
      >
        {doctorsErr ? <p className="bmc-login-form__error">{doctorsErr}</p> : null}
        <div className="bmc-table-wrap">
          <table className="bmc-table">
            <thead>
              <tr>
                <th className="bmc-table__photo" aria-label="Profile" />
                <th>Name</th>
                <th>Email</th>
                <th>Approval</th>
                <th>Active</th>
                <th>Featured</th>
                <th className="bmc-table__actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.doctors.map((d) => (
                <tr key={d._id}>
                  <td className="bmc-table__avatar">
                    {(() => {
                      const url = trimImageUrl(d.profile_image);
                      const hasPhoto = isUsableImageUrl(url);
                      const label = `Dr. ${d.first_name} ${d.last_name}`.trim() || d.email;
                      const initials = doctorDisplayInitials(d.first_name, d.last_name);
                      if (hasPhoto) {
                        return (
                          <button
                            type="button"
                            className="bmc-doc-avatar-btn"
                            onClick={() => setAvatarPreview({ url, label })}
                            aria-label={`View profile photo, ${label}`}
                          >
                            <img src={url} alt="" className="bmc-doc-avatar-img" />
                          </button>
                        );
                      }
                      return (
                        <div
                          className="bmc-doc-avatar-fallback"
                          title={label}
                          aria-label={`${label}, no profile photo`}
                          role="img"
                        >
                          {initials}
                        </div>
                      );
                    })()}
                  </td>
                  <td>
                    Dr. {d.first_name} {d.last_name}
                  </td>
                  <td>{d.email}</td>
                  <td>
                    <span
                      className={
                        d.approval_status === 'pending'
                          ? 'bmc-status-pill bmc-status-pill--warn'
                          : d.approval_status === 'approved'
                            ? 'bmc-status-pill bmc-status-pill--positive'
                            : d.approval_status === 'rejected'
                              ? 'bmc-status-pill bmc-status-pill--negative'
                              : 'bmc-status-pill bmc-status-pill--muted'
                      }
                    >
                      {d.approval_status}
                    </span>
                  </td>
                  <td>
                    <span
                      className={
                        d.is_active === false
                          ? 'bmc-status-pill bmc-status-pill--negative'
                          : 'bmc-status-pill bmc-status-pill--positive'
                      }
                    >
                      {d.is_active === false ? 'No' : 'Yes'}
                    </span>
                  </td>
                  <td>
                    {d.approval_status === 'approved' ? (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!!d.is_featured}
                        aria-label={`Featured for Dr. ${d.first_name} ${d.last_name}`}
                        disabled={featuredBusy === d._id}
                        className={`bmc-featured-switch${d.is_featured ? ' bmc-featured-switch--on' : ''}`}
                        onClick={() => toggleDoctorFeatured(d, !d.is_featured)}
                      >
                        <span className="bmc-featured-switch__thumb" aria-hidden />
                      </button>
                    ) : (
                      <span className="bmc-admin-meta">—</span>
                    )}
                  </td>
                  <td className="bmc-table__actions">
                    <div className="bmc-user-actions">
                      {d.approval_status === 'pending' ? (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            className="bmc-user-actions__accept"
                            loading={doctorPendingBusy === d._id && doctorPendingKind === 'approve'}
                            loadingLabel="Accepting…"
                            onClick={() => approvePendingDoctor(d._id)}
                          >
                            Accept
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            className="bmc-user-actions__reject"
                            loading={doctorPendingBusy === d._id && doctorPendingKind === 'reject'}
                            loadingLabel="Rejecting…"
                            onClick={() => rejectPendingDoctor(d._id)}
                          >
                            Reject
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button type="button" variant="ghost" onClick={() => setEditor({ kind: 'doctor', record: d })}>
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            className="bmc-user-actions__danger"
                            onClick={() =>
                              setDeleteTarget({
                                kind: 'doctor',
                                id: d._id,
                                name: `Dr. ${d.first_name} ${d.last_name}`.trim() || d.email,
                              })
                            }
                          >
                            Delete
                          </Button>
                          {d.approval_status !== 'rejected' ? (
                            <Button
                              type="button"
                              variant="ghost"
                              className={d.is_active === false ? undefined : 'bmc-user-actions__deactivate'}
                              loading={toggling === `doctor:${d._id}`}
                              loadingLabel={d.is_active === false ? 'Activating…' : 'Deactivating…'}
                              onClick={() => toggle('doctor', d._id, d.is_active === false)}
                            >
                              {d.is_active === false ? 'Activate' : 'Deactivate'}
                            </Button>
                          ) : null}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
