import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { doctorApi } from '../../services/doctorApi';
import { useToast } from '../../context/ToastContext';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { Input, TextArea, Select } from '../common/Input';
import { SkeletonDashboard } from '../common/Skeleton';
import { DoctorScheduleBuilder } from './DoctorScheduleBuilder';
import { dayTimeSpan, groupSchedulesByWeekday, scheduleDaySummary } from '../../utils/doctorScheduleDisplay';
import '../common/Field.css';
import '../admin/AdminUserEditorModal.css';
import './DoctorWorkspace.css';
import './DoctorHistory.css';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function qualificationStringToTags(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const lines = raw.split(/\r?\n/).map((t) => t.trim()).filter(Boolean);
  if (lines.length > 0) return lines;
  return raw.trim() ? [raw.trim()] : [];
}

const WORKSPACE_TABS = ['profile', 'schedule', 'appointments', 'history', 'reports', 'research'];

export function DoctorWorkspace() {
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [appts, setAppts] = useState([]);
  const [reports, setReports] = useState([]);
  const [research, setResearch] = useState([]);
  const [historyPatientId, setHistoryPatientId] = useState('');
  const [history, setHistory] = useState(null);
  const [visitedPatients, setVisitedPatients] = useState([]);
  const [loadingVisited, setLoadingVisited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [addingSchedule, setAddingSchedule] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [creatingReport, setCreatingReport] = useState(false);
  const [creatingRx, setCreatingRx] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [aptBusy, setAptBusy] = useState(null);
  const [visitCompleteFor, setVisitCompleteFor] = useState(null);
  const [visitDiagnosis, setVisitDiagnosis] = useState('');
  const [visitDxNotes, setVisitDxNotes] = useState('');
  const [visitTxNotes, setVisitTxNotes] = useState('');
  const [visitCompleteBusy, setVisitCompleteBusy] = useState(false);
  const [resDel, setResDel] = useState(null);
  const [qualificationTags, setQualificationTags] = useState([]);
  const [qualDraft, setQualDraft] = useState('');

  const schedulesByDay = useMemo(() => groupSchedulesByWeekday(schedules), [schedules]);

  useEffect(() => {
    const w = location.state?.workspaceTab;
    if (w && WORKSPACE_TABS.includes(w)) setTab(w);
  }, [location.state, location.key]);

  async function loadProfile() {
    const { data } = await doctorApi.profile();
    setProfile(data);
  }

  async function loadSchedules() {
    const { data } = await doctorApi.schedules();
    setSchedules(data);
  }

  async function loadAppts() {
    const { data } = await doctorApi.appointments();
    setAppts(data);
  }

  async function loadReports() {
    const { data } = await doctorApi.reports();
    setReports(data);
  }

  async function loadResearch() {
    const { data } = await doctorApi.research();
    setResearch(data);
  }

  useEffect(() => {
    loadProfile()
      .catch((err) => showError(err.response?.data?.message || 'Could not load profile'))
      .finally(() => setLoading(false));
  }, [showError]);

  useEffect(() => {
    if (tab === 'schedule') loadSchedules();
    if (tab === 'appointments') loadAppts();
    if (tab === 'reports') loadReports();
    if (tab === 'research') loadResearch();
  }, [tab]);

  useEffect(() => {
    if (tab !== 'history') return;
    let cancelled = false;
    setLoadingVisited(true);
    doctorApi
      .visitedPatients()
      .then(({ data }) => {
        if (!cancelled) setVisitedPatients(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!cancelled) showError(err.response?.data?.message || 'Could not load patient list');
      })
      .finally(() => {
        if (!cancelled) setLoadingVisited(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, showError]);

  useEffect(() => {
    if (!profile) return;
    setQualificationTags(qualificationStringToTags(profile.qualification));
    setQualDraft('');
  }, [profile?._id, profile?.qualification]);

  async function saveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const fd = new FormData(e.target);
      const body = Object.fromEntries(fd.entries());
      const { data } = await doctorApi.updateProfile(body);
      setProfile(data);
      showSuccess('Profile saved.');
    } catch (err) {
      showError(err.response?.data?.message || 'Could not save profile');
    } finally {
      setSavingProfile(false);
    }
  }

  async function onProfileImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await doctorApi.uploadProfileImage(fd);
      setProfile(data);
      showSuccess('Profile photo updated.');
    } catch (err) {
      showError(err.response?.data?.message || 'Could not upload photo');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  }

  async function addSchedule(e) {
    e.preventDefault();
    setAddingSchedule(true);
    try {
      const fd = new FormData(e.target);
      await doctorApi.createSchedule({
        available_day: fd.get('available_day'),
        start_time: fd.get('start_time'),
        end_time: fd.get('end_time'),
      });
      e.target.reset();
      loadSchedules();
      showSuccess('Availability window added.');
    } catch (err) {
      showError(err.response?.data?.message || 'Could not add availability');
    } finally {
      setAddingSchedule(false);
    }
  }

  async function setStatus(id, status) {
    setAptBusy(`${id}:${status}`);
    try {
      await doctorApi.setAppointmentStatus(id, status);
      loadAppts();
      showSuccess('Appointment updated.');
    } catch (err) {
      showError(err.response?.data?.message || 'Could not update appointment');
    } finally {
      setAptBusy(null);
    }
  }

  function openVisitCompleteModal(appt) {
    setVisitCompleteFor(appt);
    setVisitDiagnosis('');
    setVisitDxNotes('');
    setVisitTxNotes('');
  }

  function closeVisitCompleteModal() {
    if (visitCompleteBusy) return;
    setVisitCompleteFor(null);
  }

  async function submitVisitComplete(e) {
    e.preventDefault();
    if (!visitCompleteFor) return;
    const dx = visitDiagnosis.trim();
    if (!dx) {
      showError('Add a short diagnosis or visit summary before completing.');
      return;
    }
    setVisitCompleteBusy(true);
    try {
      await doctorApi.createReport({
        appointment_id: visitCompleteFor._id,
        diagnosis: dx,
        diagnosis_notes: visitDxNotes.trim(),
        treatment_notes: visitTxNotes.trim(),
      });
      showSuccess('Chart note saved and visit marked completed.');
      setVisitCompleteFor(null);
      loadAppts();
      loadReports();
    } catch (err) {
      const m = err.response?.data?.message || 'Could not save chart note';
      showError(m);
    } finally {
      setVisitCompleteBusy(false);
    }
  }

  async function markCompletedWithoutChartNote(id) {
    const ok = window.confirm(
      'No clinical note will be saved for this visit. The appointment will show as completed, but there will be no diagnosis or treatment summary on file.\n\nContinue?'
    );
    if (!ok) return;
    await setStatus(id, 'completed');
  }

  async function loadHistoryForPatient(patientId, { toast = true } = {}) {
    if (!patientId) return;
    setHistoryPatientId(patientId);
    setLoadingHistory(true);
    try {
      const { data } = await doctorApi.patientHistory(patientId);
      setHistory(data);
      if (toast) showSuccess('History loaded.');
    } catch (err) {
      setHistory(null);
      showError(err.response?.data?.message || 'Could not load history');
    } finally {
      setLoadingHistory(false);
    }
  }

  async function loadHistory(e) {
    e.preventDefault();
    if (!historyPatientId) return;
    await loadHistoryForPatient(historyPatientId, { toast: true });
  }

  async function createReport(e) {
    e.preventDefault();
    setCreatingReport(true);
    try {
      const fd = new FormData(e.target);
      await doctorApi.createReport({
        appointment_id: fd.get('appointment_id'),
        diagnosis: fd.get('diagnosis'),
        diagnosis_notes: fd.get('diagnosis_notes'),
        treatment_notes: fd.get('treatment_notes'),
      });
      e.target.reset();
      loadReports();
      loadAppts();
      showSuccess('Medical report saved.');
    } catch (err) {
      showError(err.response?.data?.message || 'Could not save report');
    } finally {
      setCreatingReport(false);
    }
  }

  async function createRx(e) {
    e.preventDefault();
    setCreatingRx(true);
    try {
      const fd = new FormData(e.target);
      await doctorApi.createPrescription({
        report_id: fd.get('report_id'),
        prescription_text: fd.get('prescription_text'),
      });
      e.target.reset();
      showSuccess('Prescription created — PDF is available on the patient portal.');
    } catch (err) {
      showError(err.response?.data?.message || 'Could not create prescription');
    } finally {
      setCreatingRx(false);
    }
  }

  async function addResearch(e) {
    e.preventDefault();
    setPublishing(true);
    try {
      const form = e.target;
      const title = form.title.value;
      const content = form.content.value;
      const category = form.category.value;
      const file = form.attachment?.files?.[0];
      const up = new FormData();
      up.append('title', title);
      up.append('content', content);
      up.append('category', category);
      if (file && file.size) up.append('attachment', file);
      await doctorApi.createResearch(up);
      e.target.reset();
      loadResearch();
      showSuccess('Post published.');
    } catch (err) {
      showError(err.response?.data?.message || 'Could not publish post');
    } finally {
      setPublishing(false);
    }
  }

  if (loading || !profile) return <SkeletonDashboard />;

  const qualTags = Array.isArray(qualificationTags) ? qualificationTags : [];
  const completedAppts = appts.filter((a) => a.status === 'confirmed' || a.status === 'completed');

  return (
    <div className="bmc-doc-work">
      <div className="bmc-tabs">
        {['profile', 'schedule', 'appointments', 'history', 'reports', 'research'].map((t) => (
          <button key={t} type="button" className={`bmc-tab ${tab === t ? 'is-on' : ''}`} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <Card title="Professional profile" subtitle="Visible to patients after approval">
          <div className="bmc-doc-profile">
            <div className="bmc-doc-profile__top">
              <div className="bmc-doc-profile__photo-block">
                {profile.profile_image ? (
                  <img src={profile.profile_image} alt="" className="bmc-doc-avatar bmc-doc-avatar--profile" />
                ) : (
                  <div className="bmc-doc-avatar-placeholder" aria-hidden>
                    <span>No photo</span>
                  </div>
                )}
                <label className={`bmc-doc-profile__file ${uploadingPhoto ? 'is-busy' : ''}`}>
                  <span className="bmc-doc-profile__file-label">Profile photo</span>
                  <input type="file" accept="image/*" onChange={onProfileImage} disabled={uploadingPhoto} />
                  {uploadingPhoto ? <span className="bmc-doc-profile__file-status">Uploading…</span> : null}
                </label>
              </div>
            </div>

            <form onSubmit={saveProfile} className="bmc-doc-form bmc-doc-profile-form">
              <input type="hidden" name="qualification" value={qualTags.join('\n')} />
              <div className="bmc-doc-profile__grid2">
                <Input name="first_name" label="First name" defaultValue={profile.first_name} required />
                <Input name="last_name" label="Last name" defaultValue={profile.last_name} required />
              </div>
              <div className="bmc-doc-profile__grid2">
                <Input name="phone" label="Phone" type="tel" defaultValue={profile.phone} />
                <Input name="specialization" label="Specialization" defaultValue={profile.specialization} />
              </div>

              <label className="bmc-field bmc-qual-tags-field">
                <span className="bmc-field__label">Qualifications</span>
                <div className="bmc-qual-tags-box">
                  {qualTags.map((tag, i) => (
                    <span key={`${i}-${tag}`} className="bmc-qual-tag">
                      <span className="bmc-qual-tag__text">{tag}</span>
                      <button
                        type="button"
                        className="bmc-qual-tag__remove"
                        aria-label={`Remove qualification: ${tag}`}
                        onClick={() =>
                          setQualificationTags((prev) =>
                            (Array.isArray(prev) ? prev : []).filter((_, j) => j !== i)
                          )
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
                    placeholder={qualTags.length ? 'Add another…' : 'Type and press Enter'}
                    aria-label="Add qualification"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const t = qualDraft.trim();
                        if (t) {
                          setQualificationTags((prev) => [...(Array.isArray(prev) ? prev : []), t]);
                          setQualDraft('');
                        }
                      } else if (e.key === 'Backspace' && qualDraft === '' && qualTags.length > 0) {
                        setQualificationTags((prev) => (Array.isArray(prev) ? prev : []).slice(0, -1));
                      }
                    }}
                  />
                </div>
              </label>

              <div className="bmc-doc-profile__long-grid">
                <TextArea name="bio" label="Bio" defaultValue={profile.bio} rows={5} />
                <TextArea
                  name="research_interests"
                  label="Research interests"
                  defaultValue={profile.research_interests}
                  rows={3}
                />
              </div>

              <div className="bmc-doc-profile__actions">
                <Button type="submit" loading={savingProfile} loadingLabel="Saving profile…">
                  Save profile
                </Button>
              </div>
            </form>
          </div>
        </Card>
      )}

      {tab === 'schedule' && (
        <Card title="Weekly availability" subtitle="Patients use this as a reference when booking">
          {schedules.length === 0 ? (
            <p className="bmc-muted bmc-sch-saved-empty">No saved slots yet. Use the builder below or a legacy window.</p>
          ) : (
            <div className="bmc-sch-saved-week">
              <h4 className="bmc-sch-saved-week__title">Saved this week</h4>
              <ul className="bmc-sch-day-cards">
                {schedulesByDay.map(({ day, rows }) => (
                  <li key={day} className="bmc-sch-day-card">
                    <div className="bmc-sch-day-card__main">
                      <strong className="bmc-sch-day-card__name">{day}</strong>
                      <p className="bmc-muted bmc-sch-day-card__summary">{scheduleDaySummary(rows)}</p>
                      <p className="bmc-muted bmc-sch-day-card__span">About {dayTimeSpan(rows)}</p>
                    </div>
                    <Button
                      type="button"
                      onClick={() => navigate(`/doctor/schedule/${encodeURIComponent(day)}`)}
                    >
                      Edit slots
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <DoctorScheduleBuilder onSaved={loadSchedules} />
          <details className="bmc-sch-legacy">
            <summary>Single open window (legacy)</summary>
            <p className="bmc-muted">
              One row covers a span of time; patients pick from fixed 30-minute options inside it. Prefer the builder
              above for visit length + gaps + breaks.
            </p>
            <form onSubmit={addSchedule} className="bmc-doc-form bmc-inline-form">
              <Select name="available_day" label="Day" defaultValue="Monday">
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
              <Input name="start_time" label="Start" type="time" required />
              <Input name="end_time" label="End" type="time" required />
              <Button type="submit" loading={addingSchedule} loadingLabel="Adding availability…">
                Add window
              </Button>
            </form>
          </details>
        </Card>
      )}

      {tab === 'appointments' && (
        <Card
          title="Appointments"
          subtitle="Confirm or reject requests. To finish a confirmed visit, add a brief chart note (diagnosis / plan) — or mark complete without a note if you must."
        >
          {appts.length === 0 ? (
            <EmptyState title="No appointments" />
          ) : (
            <ul className="bmc-appt-doc">
              {appts.map((a) => (
                <li key={a._id}>
                  <div>
                    <strong>
                      {a.patient_id?.first_name} {a.patient_id?.last_name}
                    </strong>
                    <div className="bmc-muted">
                      {new Date(a.appointment_date).toLocaleDateString()} {a.appointment_time}
                    </div>
                    <div className="bmc-muted">{a.reason}</div>
                  </div>
                  <div className="bmc-appt-doc__actions">
                    <Badge status={a.status}>{a.status}</Badge>
                    {a.status === 'pending' && (
                      <>
                        <Button
                          type="button"
                          loading={aptBusy === `${a._id}:confirmed`}
                          loadingLabel="Confirming…"
                          onClick={() => setStatus(a._id, 'confirmed')}
                        >
                          Confirm
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          loading={aptBusy === `${a._id}:rejected`}
                          loadingLabel="Rejecting…"
                          onClick={() => setStatus(a._id, 'rejected')}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {a.status === 'confirmed' && (
                      <>
                        <Button type="button" onClick={() => openVisitCompleteModal(a)}>
                          Complete visit…
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          loading={aptBusy === `${a._id}:completed`}
                          loadingLabel="Updating…"
                          onClick={() => markCompletedWithoutChartNote(a._id)}
                        >
                          Complete without note
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {visitCompleteFor && (
            <div className="bmc-appt-complete-root" role="dialog" aria-modal="true" aria-labelledby="bmc-appt-complete-title">
              <button
                type="button"
                className="bmc-appt-complete-backdrop"
                aria-label="Close"
                onClick={closeVisitCompleteModal}
              />
              <div className="bmc-appt-complete-dialog">
                <div className="bmc-appt-complete-head">
                  <h3 id="bmc-appt-complete-title">Complete visit</h3>
                  <p className="bmc-muted">
                    <strong>
                      {visitCompleteFor.patient_id?.first_name} {visitCompleteFor.patient_id?.last_name}
                    </strong>
                    {' · '}
                    {new Date(visitCompleteFor.appointment_date).toLocaleDateString(undefined, { dateStyle: 'medium'})}{' '}
                    {visitCompleteFor.appointment_time}
                  </p>
                  <button type="button" className="bmc-appt-complete-close" onClick={closeVisitCompleteModal} aria-label="Close">
                    ×
                  </button>
                </div>
                <form onSubmit={submitVisitComplete} className="bmc-doc-form">
                  <Input
                    label="Diagnosis or visit summary"
                    required
                    value={visitDiagnosis}
                    onChange={(e) => setVisitDiagnosis(e.target.value)}
                    placeholder="e.g. Follow-up hypertension, stable"
                  />
                  <TextArea
                    label="Clinical notes (optional)"
                    value={visitDxNotes}
                    onChange={(e) => setVisitDxNotes(e.target.value)}
                    rows={3}
                  />
                  <TextArea
                    label="Treatment / plan (optional)"
                    value={visitTxNotes}
                    onChange={(e) => setVisitTxNotes(e.target.value)}
                    rows={3}
                  />
                  <div className="bmc-appt-complete-foot">
                    <Button type="button" variant="ghost" onClick={closeVisitCompleteModal} disabled={visitCompleteBusy}>
                      Cancel
                    </Button>
                    <Button type="submit" loading={visitCompleteBusy} loadingLabel="Saving…">
                      Save note & mark completed
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </Card>
      )}

      {tab === 'history' && (
        <div className="bmc-doc-history">
          <Card
            title="Patient history"
            subtitle="Patients linked to your practice — open a chart for visits, diagnosis, and notes"
          >
            <p className="bmc-doc-history__intro">
              Below are patients with at least one appointment (pending, confirmed, or completed). Use{' '}
              <strong>View medical history</strong> for the full record.
            </p>
            {loadingVisited && visitedPatients.length === 0 ? (
              <p className="bmc-muted">Loading patients…</p>
            ) : visitedPatients.length === 0 ? (
              <div className="bmc-doc-history-empty">No patients yet — appointments will appear here.</div>
            ) : (
              <div className="bmc-doc-history__grid">
                {visitedPatients.map((row) => {
                  const p = row.patient;
                  const lv = row.last_visit;
                  const lr = row.latest_report;
                  const lastDate = lv?.appointment_date
                    ? new Date(lv.appointment_date).toLocaleDateString(undefined, { dateStyle: 'medium' })
                    : '—';
                  const dxPreview =
                    lr?.diagnosis?.trim() ||
                    (lr?.diagnosis_notes ? lr.diagnosis_notes.trim().slice(0, 140) : '') ||
                    null;
                  return (
                    <article key={p._id} className="bmc-doc-history-card">
                      <div className="bmc-doc-history-card__head">
                        <h4 className="bmc-doc-history-card__name">
                          {p.first_name} {p.last_name}
                        </h4>
                        <Badge>{row.visit_count} visit{row.visit_count === 1 ? '' : 's'}</Badge>
                      </div>
                      <ul className="bmc-doc-history-card__meta">
                        {p.phone ? (
                          <li>
                            <strong>Phone</strong> {p.phone}
                          </li>
                        ) : null}
                        {p.date_of_birth ? (
                          <li>
                            <strong>DOB</strong>{' '}
                            {new Date(p.date_of_birth).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                          </li>
                        ) : null}
                        {p.address ? (
                          <li>
                            <strong>Address</strong> {p.address}
                          </li>
                        ) : null}
                        <li>
                          <strong>Last encounter</strong> {lastDate}
                          {lv?.status ? (
                            <>
                              {' '}
                              · <span className="bmc-muted">{lv.status}</span>
                            </>
                          ) : null}
                        </li>
                      </ul>
                      {dxPreview ? (
                        <div className="bmc-doc-history-card__dx">
                          <span className="bmc-doc-history-card__dx-label">Latest on file</span>
                          <p className="bmc-doc-history-card__dx-text">{dxPreview}</p>
                        </div>
                      ) : (
                        <div className="bmc-doc-history-card__dx">
                          <span className="bmc-doc-history-card__dx-label">Clinical notes</span>
                          <p className="bmc-doc-history-card__dx-text bmc-muted">No report filed yet for this chart.</p>
                        </div>
                      )}
                      <div className="bmc-doc-history-card__actions">
                        <Button
                          type="button"
                          variant="primary"
                          loading={loadingHistory && historyPatientId === p._id}
                          loadingLabel="Opening…"
                          onClick={() => loadHistoryForPatient(p._id, { toast: false })}
                        >
                          View medical history
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <details className="bmc-doc-history__advanced">
              <summary>Load by patient ID</summary>
              <form onSubmit={loadHistory} className="bmc-inline-form">
                <Input
                  label="Patient ID"
                  value={historyPatientId}
                  onChange={(e) => setHistoryPatientId(e.target.value)}
                  placeholder="MongoDB _id"
                />
                <Button type="submit" loading={loadingHistory} loadingLabel="Loading history…">
                  Load history
                </Button>
              </form>
            </details>

            {history && history.patient && (
              <section className="bmc-doc-history-detail" aria-live="polite">
                <div className="bmc-doc-history-detail__head">
                  <h4 className="bmc-doc-history-detail__title">
                    {history.patient.first_name} {history.patient.last_name}
                  </h4>
                  <p className="bmc-doc-history-detail__demographics">
                    {[history.patient.phone, history.patient.email, history.patient.gender, history.patient.address]
                      .filter(Boolean)
                      .join(' · ')}
                    {history.patient.date_of_birth ? (
                      <>
                        <br />
                        DOB{' '}
                        {new Date(history.patient.date_of_birth).toLocaleDateString(undefined, {
                          dateStyle: 'long',
                        })}
                      </>
                    ) : null}
                  </p>
                </div>

                <h5 className="bmc-doc-history-detail__section-title">Appointments with you</h5>
                <ul className="bmc-doc-history-appts">
                  {history.appointments.length === 0 ? (
                    <li className="bmc-muted">No appointments.</li>
                  ) : (
                    history.appointments.map((a) => (
                      <li key={a._id}>
                        <span>
                          {a.appointment_date
                            ? new Date(a.appointment_date).toLocaleDateString(undefined, { dateStyle: 'medium' })
                            : '—'}{' '}
                          {a.appointment_time || ''}
                        </span>
                        <Badge>{a.status}</Badge>
                        {a.reason ? <span className="bmc-muted">{a.reason}</span> : null}
                      </li>
                    ))
                  )}
                </ul>

                <h5 className="bmc-doc-history-detail__section-title">Medical reports</h5>
                <div className="bmc-doc-history-reports">
                  {history.reports.length === 0 ? (
                    <p className="bmc-muted">No reports in the chart yet.</p>
                  ) : (
                    history.reports.map((r) => (
                      <article key={r._id} className="bmc-doc-history-report">
                        <div className="bmc-doc-history-report__head">
                          <span>
                            {r.createdAt
                              ? new Date(r.createdAt).toLocaleString(undefined, {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })
                              : '—'}
                          </span>
                          <span>
                            Dr. {r.doctor_id?.first_name} {r.doctor_id?.last_name}
                          </span>
                        </div>
                        <p className="bmc-doc-history-report__dx">
                          {(r.diagnosis && r.diagnosis.trim()) ||
                            (r.diagnosis_notes && r.diagnosis_notes.trim().slice(0, 200)) ||
                            '—'}
                        </p>
                        {r.diagnosis_notes ? (
                          <div className="bmc-doc-history-report__block">
                            <span className="bmc-doc-history-report__block-label">Diagnosis notes</span>
                            {r.diagnosis_notes}
                          </div>
                        ) : null}
                        {r.treatment_notes ? (
                          <div className="bmc-doc-history-report__block">
                            <span className="bmc-doc-history-report__block-label">Treatment / plan</span>
                            {r.treatment_notes}
                          </div>
                        ) : null}
                      </article>
                    ))
                  )}
                </div>
              </section>
            )}
          </Card>
        </div>
      )}

      {tab === 'reports' && (
        <div className="bmc-stack">
          <Card
            title="Create medical report"
            subtitle="One report per appointment. Confirmed visits can also be completed from Appointments with the chart-note flow."
          >
            <form onSubmit={createReport} className="bmc-doc-form">
              <Select name="appointment_id" label="Appointment" required>
                <option value="">Select…</option>
                {completedAppts.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.patient_id?.last_name} — {new Date(a.appointment_date).toLocaleDateString()} {a.appointment_time}
                  </option>
                ))}
              </Select>
              <Input name="diagnosis" label="Diagnosis (short label)" placeholder="e.g. Essential hypertension" />
              <TextArea name="diagnosis_notes" label="Diagnosis notes" />
              <TextArea name="treatment_notes" label="Treatment notes" />
              <Button type="submit" loading={creatingReport} loadingLabel="Saving report…">
                Store securely
              </Button>
            </form>
          </Card>
          <Card title="Create PDF prescription" subtitle="Links to an existing report">
            <form onSubmit={createRx} className="bmc-doc-form">
              <Select name="report_id" label="Report" required>
                <option value="">Select…</option>
                {reports.map((r) => (
                  <option key={r._id} value={r._id}>
                    {new Date(r.createdAt).toLocaleDateString()} —{' '}
                    {(r.diagnosis && r.diagnosis.trim()) || r.diagnosis_notes?.slice(0, 40) || 'Report'}
                  </option>
                ))}
              </Select>
              <TextArea name="prescription_text" label="Prescription text" required />
              <Button type="submit" loading={creatingRx} loadingLabel="Generating PDF…">
                Generate PDF
              </Button>
            </form>
          </Card>
          <Card title="Your reports">
            {reports.length === 0 ? (
              <EmptyState title="No reports yet" />
            ) : (
              <ul className="bmc-rep-list">
                {reports.map((r) => (
                  <li key={r._id}>
                    {new Date(r.createdAt).toLocaleString()} — {r.patient_id?.last_name}:{' '}
                    {(r.diagnosis && r.diagnosis.trim()) || r.diagnosis_notes?.slice(0, 100) || '—'}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === 'research' && (
        <div className="bmc-stack">
          <Card title="Publish to your feed" subtitle="Patients see this on your profile">
            <form onSubmit={addResearch} className="bmc-doc-form">
              <Input name="title" label="Title" required />
              <Input name="category" label="Category" />
              <TextArea name="content" label="Content" />
              <label className="bmc-file-inline">
                Attachment <input type="file" name="attachment" />
              </label>
              <Button type="submit" loading={publishing} loadingLabel="Publishing…">
                Publish
              </Button>
            </form>
          </Card>
          <Card title="Your posts">
            <ul className="bmc-rep-list">
              {research.map((p) => (
                <li key={p._id}>
                  <strong>{p.title}</strong> — {p.category}
                  <Button
                    type="button"
                    variant="ghost"
                    loading={resDel === p._id}
                    loadingLabel="Deleting…"
                    onClick={async () => {
                      setResDel(p._id);
                      try {
                        await doctorApi.deleteResearch(p._id);
                        loadResearch();
                        showSuccess('Post removed.');
                      } catch (err) {
                        showError(err.response?.data?.message || 'Could not delete post');
                      } finally {
                        setResDel(null);
                      }
                    }}
                  >
                    Delete
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
