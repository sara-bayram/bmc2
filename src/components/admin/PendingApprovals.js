import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { adminApi } from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { SkeletonBlock } from '../common/Skeleton';
import { ConfirmModal } from './ConfirmModal';
import './PendingApprovals.css';

function qualificationToList(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const lines = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (lines.length > 0) return lines;
  return raw.trim() ? [raw.trim()] : [];
}

function formatRegisteredDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return format(d, 'MMM d, yyyy');
}

export function PendingApprovals({ onChanged }) {
  const { showSuccess, showError } = useToast();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);
  const [actionKind, setActionKind] = useState(null);
  const [approveModalDoctor, setApproveModalDoctor] = useState(null);
  const [approveModalFeatured, setApproveModalFeatured] = useState(false);
  const [formError, setFormError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const { data } = await adminApi.pendingDoctors();
      setList(data);
    } catch (e) {
      showError(e.response?.data?.message || 'Could not load pending applications');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openApproveModal(d) {
    setFormError('');
    setApproveModalFeatured(false);
    setApproveModalDoctor(d);
  }

  function closeApproveModal() {
    if (actingId) return;
    setApproveModalDoctor(null);
  }

  async function confirmApprove() {
    if (!approveModalDoctor) return;
    const id = approveModalDoctor._id;
    setActingId(id);
    setActionKind('approve');
    setFormError('');
    try {
      await adminApi.approveDoctor(id, approveModalFeatured ? { is_featured: true } : {});
      setApproveModalDoctor(null);
      await load();
      onChanged?.();
      showSuccess('Doctor approved.');
    } catch (e) {
      const m = e.response?.data?.message || 'Could not approve';
      setFormError(m);
      showError(m);
    } finally {
      setActingId(null);
      setActionKind(null);
    }
  }

  async function reject(id) {
    setActingId(id);
    setActionKind('reject');
    try {
      await adminApi.rejectDoctor(id);
      await load();
      onChanged?.();
      showSuccess('Application rejected.');
    } catch (e) {
      showError(e.response?.data?.message || 'Could not reject application');
    } finally {
      setActingId(null);
      setActionKind(null);
    }
  }

  const approveBusy = Boolean(
    approveModalDoctor && actingId === approveModalDoctor._id && actionKind === 'approve'
  );

  if (loading) {
    return (
      <Card title="Doctor registrations" subtitle="Approve or reject new physician applications">
        <SkeletonBlock lines={5} />
      </Card>
    );
  }

  return (
    <Card title="Doctor registrations" subtitle="Approve or reject new physician applications">
      <ConfirmModal
        open={Boolean(approveModalDoctor)}
        title={
          approveModalDoctor
            ? `Approve Dr. ${approveModalDoctor.first_name} ${approveModalDoctor.last_name}?`
            : ''
        }
        onClose={closeApproveModal}
        onConfirm={confirmApprove}
        confirmLabel="Approve"
        cancelLabel="Cancel"
        variant="primary"
        busy={approveBusy}
      >
        <div className="bmc-approve-modal__content">
          <div className="bmc-pending-featured">
            <button
              type="button"
              role="switch"
              aria-checked={approveModalFeatured}
              aria-label="Feature on homepage"
              className={`bmc-featured-switch${approveModalFeatured ? ' bmc-featured-switch--on' : ''}`}
              disabled={approveBusy}
              onClick={() => setApproveModalFeatured((v) => !v)}
            >
              <span className="bmc-featured-switch__thumb" aria-hidden />
            </button>
            <span className="bmc-pending-featured__label">Feature on homepage</span>
          </div>
          <p className="bmc-pending-featured__hint">
            Requires profile photo, name, and specialization — usually after the doctor completes their profile.
          </p>
        </div>
      </ConfirmModal>

      {formError ? <p className="bmc-login-form__error">{formError}</p> : null}
      {list.length === 0 ? (
        <EmptyState title="No pending applications" hint="New doctor sign-ups will appear here." />
      ) : (
        <ul className="bmc-pending-list">
          {list.map((d) => {
            const qualPills = qualificationToList(d.qualification);
            const registered = formatRegisteredDate(d.createdAt);
            return (
            <li key={d._id} className="bmc-pending-card">
              <div className="bmc-pending-card__accent" aria-hidden />
              <div className="bmc-pending-card__main">
                <div className="bmc-pending-card__header">
                  <p className="bmc-pending-card__name">
                    Dr. {d.first_name} {d.last_name}
                  </p>
                  {registered ? (
                    <span className="bmc-pending-date-pill" title={`Registered ${registered}`}>
                      {registered}
                    </span>
                  ) : null}
                </div>

                <div className="bmc-pending-grid">
                  <div className="bmc-pending-field">
                    <span className="bmc-pending-field__label">Email</span>
                    <span className="bmc-pending-field__value">{d.email || '—'}</span>
                  </div>
                  <div className="bmc-pending-field">
                    <span className="bmc-pending-field__label">Phone</span>
                    <span className="bmc-pending-field__value">{d.phone?.trim() || '—'}</span>
                  </div>
                  <div className="bmc-pending-field bmc-pending-field--wide">
                    <span className="bmc-pending-field__label">Specialization</span>
                    <span className="bmc-pending-field__value">{d.specialization?.trim() || 'Not set'}</span>
                  </div>
                </div>

                {qualPills.length > 0 ? (
                  <div className="bmc-pending-qual-block">
                    <span className="bmc-pending-field__label">Qualifications</span>
                    <div className="bmc-pending-qual-pills">
                      {qualPills.map((q, i) => (
                        <span key={`${i}-${q}`} className="bmc-pending-qual-pill">
                          {q}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {d.bio?.trim() ? (
                  <div className="bmc-pending-block">
                    <span className="bmc-pending-field__label">Bio</span>
                    <p className="bmc-pending-block__text">{d.bio.trim()}</p>
                  </div>
                ) : null}

                {d.research_interests?.trim() ? (
                  <div className="bmc-pending-block">
                    <span className="bmc-pending-field__label">Research interests</span>
                    <p className="bmc-pending-block__text">{d.research_interests.trim()}</p>
                  </div>
                ) : null}

                <div className="bmc-pending-profile-row">
                  <span className="bmc-pending-field__label">Profile photo</span>
                  {d.profile_image?.trim() ? (
                    <a
                      className="bmc-pending-profile-thumb-wrap"
                      href={d.profile_image.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <img
                        className="bmc-pending-profile-thumb"
                        src={d.profile_image.trim()}
                        alt={`Profile photo, Dr. ${d.first_name} ${d.last_name}`}
                      />
                      <span className="bmc-pending-profile-link">Open image</span>
                    </a>
                  ) : (
                    <span className="bmc-pending-field__value bmc-pending-field__value--muted">Not provided</span>
                  )}
                </div>
              </div>
              <div className="bmc-pending-card__actions">
                <Button
                  type="button"
                  variant="ghost"
                  className="bmc-user-actions__accept"
                  loading={actingId === d._id && actionKind === 'approve'}
                  loadingLabel="Approving…"
                  onClick={() => openApproveModal(d)}
                >
                  Approve
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="bmc-user-actions__reject"
                  loading={actingId === d._id && actionKind === 'reject'}
                  loadingLabel="Rejecting…"
                  onClick={() => reject(d._id)}
                >
                  Reject
                </Button>
              </div>
            </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
