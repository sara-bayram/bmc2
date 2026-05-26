import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { doctorApi } from '../../services/doctorApi';
import { useToast } from '../../context/ToastContext';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select } from '../../components/common/Input';
import { EmptyState } from '../../components/common/EmptyState';
import { Spinner } from '../../components/common/Spinner';
import { dayTimeSpan as dayTimeSpanLabel } from '../../utils/doctorScheduleDisplay';
import '../../components/common/Field.css';
import './DoctorDaySchedulePage.css';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function matchWeekday(param) {
  if (!param) return null;
  const decoded = decodeURIComponent(String(param).trim());
  return DAYS.find((d) => d.toLowerCase() === decoded.toLowerCase()) || null;
}

function toMinutes(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const mi = parseInt(m[2], 10);
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}

function validateSlotTimes(start, end) {
  if (!start || !end) return 'Start and end times are required.';
  const s = toMinutes(start);
  const e = toMinutes(end);
  if (s == null || e == null) return 'Use valid times (HH:MM).';
  if (e <= s) return 'End time must be after start time.';
  return null;
}

export function DoctorDaySchedulePage() {
  const { weekday: weekdayParam } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const backToCalendar = location.state?.doctorDashboardTab === 'calendar';
  const { showSuccess, showError } = useToast();
  const weekday = useMemo(() => matchWeekday(weekdayParam), [weekdayParam]);

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ start_time: '', end_time: '', slot_kind: 'block', slot_status: 'open' });
  const [saveBusy, setSaveBusy] = useState(null);
  const [delBusy, setDelBusy] = useState(null);

  const loadDay = useCallback(async () => {
    if (!weekday) return;
    setLoading(true);
    try {
      const { data } = await doctorApi.schedules();
      const list = Array.isArray(data) ? data : [];
      setRows(
        list
          .filter((s) => s.available_day === weekday)
          .sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)))
      );
    } catch (err) {
      showError(err.response?.data?.message || 'Could not load schedule');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [weekday, showError]);

  useEffect(() => {
    loadDay();
  }, [loadDay]);

  const goBack = useCallback(() => {
    navigate('/doctor', {
      state: backToCalendar ? { doctorDashboardTab: 'calendar' } : { workspaceTab: 'schedule' },
    });
  }, [navigate, backToCalendar]);

  function startEdit(s) {
    setEditingId(s._id);
    setDraft({
      start_time: s.start_time || '',
      end_time: s.end_time || '',
      slot_kind: (s.slot_kind || 'window') === 'block' ? 'block' : 'window',
      slot_status: s.slot_status === 'blocked' ? 'blocked' : 'open',
    });
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function saveEdit(id) {
    const msg = validateSlotTimes(draft.start_time, draft.end_time);
    if (msg) {
      showError(msg);
      return;
    }
    setSaveBusy(id);
    try {
      await doctorApi.updateSchedule(id, {
        available_day: weekday,
        start_time: draft.start_time,
        end_time: draft.end_time,
        slot_kind: draft.slot_kind,
        slot_status: draft.slot_status,
      });
      showSuccess('Slot updated.');
      setEditingId(null);
      await loadDay();
    } catch (err) {
      showError(err.response?.data?.message || 'Could not update slot');
    } finally {
      setSaveBusy(null);
    }
  }

  async function removeSlot(id) {
    if (!window.confirm('Remove this slot? Patients will no longer see this time.')) return;
    setDelBusy(id);
    try {
      await doctorApi.deleteSchedule(id);
      showSuccess('Slot removed.');
      if (editingId === id) setEditingId(null);
      await loadDay();
    } catch (err) {
      showError(err.response?.data?.message || 'Could not remove slot');
    } finally {
      setDelBusy(null);
    }
  }

  const navItems = useMemo(
    () => [
      {
        label: 'Practice workspace',
        hint: 'Profile, schedule, visits',
        onClick: goBack,
        active: true,
      },
      {
        label: 'Calendar',
        hint: 'Bookings by day',
        onClick: () => navigate('/doctor', { state: { doctorDashboardTab: 'calendar' } }),
        active: false,
      },
    ],
    [goBack, navigate]
  );

  if (!weekday) {
    return <Navigate to="/doctor" replace state={{ workspaceTab: 'schedule' }} />;
  }

  return (
    <AppShell
      brand="Doctor"
      title={`${weekday} · slots`}
      subtitle="Edit individual visit slots or windows. Use the weekly builder to regenerate a full day."
      navItems={navItems}
    >
      <div className="bmc-doc-day-sch">
        <div className="bmc-doc-day-sch__toolbar">
          <Button type="button" variant="ghost" onClick={goBack}>
            {backToCalendar ? '← Back to calendar' : '← Weekly schedule'}
          </Button>
        </div>

        {loading ? (
          <Spinner label="Loading slots…" />
        ) : rows.length === 0 ? (
          <Card>
            <EmptyState title={`No slots on ${weekday}`} />
            <p className="bmc-muted bmc-doc-day-sch__empty-hint">
              Add availability from Practice workspace → Schedule, or use the builder there.
            </p>
            <Button type="button" onClick={goBack}>
              {backToCalendar ? 'Back to calendar' : 'Go to schedule'}
            </Button>
          </Card>
        ) : (
          <Card>
            <p className="bmc-muted bmc-doc-day-sch__meta">
              {rows.length} entr{rows.length === 1 ? 'y' : 'ies'} · spans about {dayTimeSpanLabel(rows)}
            </p>
            <ul className="bmc-doc-day-sch__list">
              {rows.map((s) => (
                <li key={s._id} className="bmc-doc-day-sch__item">
                  {editingId === s._id ? (
                    <div className="bmc-doc-day-sch__edit">
                      <div className="bmc-doc-day-sch__edit-grid">
                        <Input
                          label="Start"
                          type="time"
                          value={draft.start_time}
                          onChange={(e) => setDraft((d) => ({ ...d, start_time: e.target.value }))}
                        />
                        <Input
                          label="End"
                          type="time"
                          value={draft.end_time}
                          onChange={(e) => setDraft((d) => ({ ...d, end_time: e.target.value }))}
                        />
                        <Select
                          label="Type"
                          value={draft.slot_kind}
                          onChange={(e) => setDraft((d) => ({ ...d, slot_kind: e.target.value }))}
                        >
                          <option value="block">Visit slot</option>
                          <option value="window">Open window (legacy)</option>
                        </Select>
                        <Select
                          label="Status"
                          value={draft.slot_status}
                          onChange={(e) => setDraft((d) => ({ ...d, slot_status: e.target.value }))}
                        >
                          <option value="open">Open</option>
                          <option value="blocked">Blocked</option>
                        </Select>
                      </div>
                      <div className="bmc-doc-day-sch__edit-actions">
                        <Button type="button" variant="ghost" onClick={cancelEdit}>
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          loading={saveBusy === s._id}
                          loadingLabel="Saving…"
                          onClick={() => saveEdit(s._id)}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="bmc-doc-day-sch__row">
                      <div>
                        <strong>
                          {s.start_time}–{s.end_time}
                        </strong>
                        <span className="bmc-muted">
                          {' '}
                          · {(s.slot_kind || 'window') === 'block' ? 'visit slot' : 'open window'}
                          {s.slot_status === 'blocked' ? ' · blocked' : ''}
                        </span>
                      </div>
                      <div className="bmc-doc-day-sch__row-actions">
                        <Button type="button" variant="ghost" onClick={() => startEdit(s)}>
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="bmc-doc-day-sch__remove"
                          loading={delBusy === s._id}
                          loadingLabel="Removing…"
                          onClick={() => removeSlot(s._id)}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
