import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { addDays, format, startOfDay } from 'date-fns';
import { doctorApi } from '../../services/doctorApi';
import { useToast } from '../../context/ToastContext';
import { applyTodayCutoff, formatDisplayTime, slotsForDate } from '../../utils/bookingSlots';
import { validateScheduleBuilderPayload } from '../../utils/scheduleValidation';
import { Button } from '../common/Button';
import { Input, Select } from '../common/Input';
import './DoctorScheduleBuilder.css';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const JS_DOW = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

const SESSION_OPTIONS = [15, 20, 30, 45, 60];
const GAP_OPTIONS = [0, 5, 10, 15, 20, 30];

function nextOccurrence(dayName, from = new Date()) {
  const target = JS_DOW[dayName];
  const base = startOfDay(from);
  for (let i = 0; i < 8; i++) {
    const d = addDays(base, i);
    if (d.getDay() === target) return d;
  }
  return base;
}

let breakKey = 0;
function newBreakRow() {
  breakKey += 1;
  return { key: `b-${breakKey}`, start: '', end: '' };
}

function sortPresetDays(keys) {
  return [...keys].sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b));
}

function nextWeekdayName(current) {
  const i = DAYS.indexOf(current);
  if (i < 0 || i >= DAYS.length - 1) return 'Monday';
  return DAYS[i + 1];
}

const DEFAULT_FORM = {
  windowStart: '08:00',
  windowEnd: '18:00',
  sessionMinutes: 30,
  gapMinutes: 5,
  breaksEnabled: false,
  replaceExisting: true,
};

export function DoctorScheduleBuilder({ onSaved }) {
  const { showSuccess, showError } = useToast();
  const [day, setDay] = useState('Monday');
  const [windowStart, setWindowStart] = useState('08:00');
  const [windowEnd, setWindowEnd] = useState('18:00');
  const [sessionMinutes, setSessionMinutes] = useState(30);
  const [gapMinutes, setGapMinutes] = useState(5);
  const [breaksEnabled, setBreaksEnabled] = useState(false);
  const [plannedBreaks, setPlannedBreaks] = useState([newBreakRow()]);
  const [replaceExisting, setReplaceExisting] = useState(true);

  const [presets, setPresets] = useState({});
  const [copyFromSelection, setCopyFromSelection] = useState('');
  const [presetLocked, setPresetLocked] = useState(false);
  const [lockedFromDay, setLockedFromDay] = useState(null);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewRows, setPreviewRows] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [generateBusy, setGenerateBusy] = useState(false);
  const [generateMsg, setGenerateMsg] = useState('');

  const buildPayload = useCallback(() => {
    const breaks = breaksEnabled
      ? plannedBreaks.filter((b) => b.start && b.end).map((b) => ({ start: b.start, end: b.end }))
      : [];
    return {
      available_day: day,
      window_start: windowStart,
      window_end: windowEnd,
      session_minutes: sessionMinutes,
      gap_minutes: gapMinutes,
      planned_breaks: breaks,
      replace_existing: replaceExisting,
    };
  }, [day, windowStart, windowEnd, sessionMinutes, gapMinutes, breaksEnabled, plannedBreaks, replaceExisting]);

  const presetKeysSorted = useMemo(() => sortPresetDays(Object.keys(presets)), [presets]);

  /** Don’t offer “load from” the same weekday you’re editing (avoids Tuesday→Tuesday confusion). */
  const loadPresetOptions = useMemo(() => presetKeysSorted.filter((d) => d !== day), [presetKeysSorted, day]);

  useEffect(() => {
    if (lockedFromDay && day === lockedFromDay) {
      setPresetLocked(false);
      setLockedFromDay(null);
      setCopyFromSelection('');
    }
  }, [day, lockedFromDay]);

  const runValidation = useCallback(() => {
    if (breaksEnabled) {
      const complete = plannedBreaks.filter((b) => b.start && b.end);
      if (complete.length === 0) {
        return {
          ok: false,
          message: 'Add at least one closed block with start and end times, or turn off closed blocks.',
        };
      }
      for (const b of plannedBreaks) {
        if ((b.start && !b.end) || (!b.start && b.end)) {
          return {
            ok: false,
            message: 'Finish every closed block (both times) or remove incomplete rows.',
          };
        }
      }
    }
    return validateScheduleBuilderPayload(buildPayload());
  }, [buildPayload, breaksEnabled, plannedBreaks]);

  const previewDate = useMemo(() => nextOccurrence(day), [day]);
  const previewDateLabel = format(previewDate, 'EEEE, MMM d, yyyy');

  const customerSlotPreview = useMemo(() => {
    if (!previewRows.length) return [];
    const fakeSchedules = previewRows.map((r) => ({
      ...r,
      available_day: day,
      slot_kind: 'block',
      slot_status: 'open',
    }));
    const raw = slotsForDate(previewDate, fakeSchedules, {});
    const key = format(previewDate, 'yyyy-MM-dd');
    return applyTodayCutoff(key, raw, format(startOfDay(new Date()), 'yyyy-MM-dd'));
  }, [previewRows, previewDate, day]);

  function applyPresetFromSource(sourceDay) {
    const p = presets[sourceDay];
    if (!p) return;
    setWindowStart(p.window_start);
    setWindowEnd(p.window_end);
    setSessionMinutes(p.session_minutes);
    setGapMinutes(p.gap_minutes);
    setReplaceExisting(p.replace_existing);
    const br = p.planned_breaks || [];
    setBreaksEnabled(br.length > 0);
    if (br.length > 0) {
      setPlannedBreaks(
        br.map((row) => {
          breakKey += 1;
          return { key: `b-${breakKey}`, start: row.start, end: row.end };
        })
      );
    } else {
      setPlannedBreaks([newBreakRow()]);
    }
    setPresetLocked(true);
    setLockedFromDay(sourceDay);
    setCopyFromSelection(sourceDay);
  }

  function onLoadFromSavedChange(e) {
    const v = e.target.value;
    setCopyFromSelection(v);
    if (!v) {
      return;
    }
    if (v === day) {
      showError('Pick a different source day than the one you’re scheduling.');
      setCopyFromSelection('');
      return;
    }
    if (!presets[v]) {
      showError('That preset is no longer available. Save a day first, then load again.');
      setCopyFromSelection('');
      return;
    }
    applyPresetFromSource(v);
  }

  function addNextDayRow() {
    const nextDay = nextWeekdayName(day);
    setDay(nextDay);
    setWindowStart(DEFAULT_FORM.windowStart);
    setWindowEnd(DEFAULT_FORM.windowEnd);
    setSessionMinutes(DEFAULT_FORM.sessionMinutes);
    setGapMinutes(DEFAULT_FORM.gapMinutes);
    setBreaksEnabled(DEFAULT_FORM.breaksEnabled);
    setPlannedBreaks([newBreakRow()]);
    setReplaceExisting(DEFAULT_FORM.replaceExisting);
    setPresetLocked(false);
    setLockedFromDay(null);
    setCopyFromSelection('');
    setPreviewOpen(false);
    setPreviewRows([]);
    setGenerateMsg('');
    setPreviewError('');
  }

  function requestUnlockEdit() {
    const ok = window.confirm(
      'You are about to edit these settings. Any accidental change can alter the schedule you copied from another day.\n\nContinue and unlock editing?'
    );
    if (!ok) return;
    setPresetLocked(false);
    setLockedFromDay(null);
    setCopyFromSelection('');
  }

  async function runPreview() {
    const v = runValidation();
    if (!v.ok) {
      setPreviewError(v.message);
      showError(v.message);
      return;
    }
    setPreviewLoading(true);
    setPreviewError('');
    setGenerateMsg('');
    try {
      const { data } = await doctorApi.previewSchedule(buildPayload());
      setPreviewRows(data.slots || []);
      setPreviewOpen(true);
    } catch (err) {
      const m = err.response?.data?.message || 'Could not build preview';
      setPreviewError(m);
      showError(m);
    } finally {
      setPreviewLoading(false);
    }
  }

  async function runGenerate() {
    const v = runValidation();
    if (!v.ok) {
      setGenerateMsg(v.message);
      showError(v.message);
      return;
    }
    setGenerateBusy(true);
    setGenerateMsg('');
    setPreviewError('');
    try {
      const payload = buildPayload();
      const { data } = await doctorApi.generateSchedules(payload);
      const ok = `Saved ${data.created} visit slot${data.created === 1 ? '' : 's'} for ${day}.`;
      setGenerateMsg(ok);
      showSuccess(ok);
      setPreviewOpen(false);
      setPresets((prev) => ({
        ...prev,
        [day]: {
          window_start: payload.window_start,
          window_end: payload.window_end,
          session_minutes: payload.session_minutes,
          gap_minutes: payload.gap_minutes,
          planned_breaks: [...(payload.planned_breaks || [])],
          replace_existing: payload.replace_existing,
        },
      }));
      setPresetLocked(false);
      setLockedFromDay(null);
      setCopyFromSelection('');
      onSaved?.();
    } catch (err) {
      const m = err.response?.data?.message || 'Could not save schedule';
      setGenerateMsg(m);
      showError(m);
    } finally {
      setGenerateBusy(false);
    }
  }

  function addBreak() {
    if (presetLocked) return;
    setPlannedBreaks((rows) => [...rows, newBreakRow()]);
  }

  function removeBreak(key) {
    if (presetLocked) return;
    setPlannedBreaks((rows) => (rows.length <= 1 ? rows : rows.filter((r) => r.key !== key)));
  }

  function updateBreak(key, field, value) {
    if (presetLocked) return;
    setPlannedBreaks((rows) => rows.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  }

  const templateDisabled = presetLocked;

  return (
    <div className="bmc-sch-builder">
      <p className="bmc-muted bmc-sch-builder-lead">
        Choose which weekday you’re building, then enter hours or load a template from another day you already saved.
        Saving only affects that one weekday. Use <strong>Add next day</strong> when you’re done to start the next weekday
        with a blank form (or load a template again).
      </p>

      <div className="bmc-sch-builder-day-block">
        <Select label="Day you’re scheduling" value={day} onChange={(e) => setDay(e.target.value)}>
          {DAYS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
        <p className="bmc-muted bmc-sch-builder-day-hint">
          This is the only day that will change when you save. You can change it anytime, even after loading someone
          else’s template.
        </p>
      </div>

      {presetLocked && lockedFromDay && (
        <div className="bmc-sch-preset-banner" role="status">
          <p>
            Hours and breaks match <strong>{lockedFromDay}</strong> (locked). They will be saved for{' '}
            <strong>{day}</strong>. Unlock to edit times, or change the day above if you meant another weekday.
          </p>
          <Button type="button" variant="ghost" onClick={requestUnlockEdit}>
            Customize times & breaks…
          </Button>
        </div>
      )}

      <div className="bmc-sch-copy-row">
        <Select
          label="Load times from saved day"
          value={copyFromSelection}
          disabled={templateDisabled || loadPresetOptions.length === 0}
          onChange={onLoadFromSavedChange}
        >
          <option value="">
            {presetKeysSorted.length === 0
              ? 'Save at least one day first to use templates'
              : loadPresetOptions.length === 0
                ? 'No other saved days to load (try another weekday above)'
                : 'None — enter times manually'}
          </option>
          {loadPresetOptions.map((d) => (
            <option key={d} value={d}>
              {d} (saved template)
            </option>
          ))}
        </Select>
        <p className="bmc-muted bmc-sch-copy-hint">
          Optional: pull open hours, visit length, gaps, and closed blocks from a day you already saved. Loaded fields
          lock until you customize, so you don’t overwrite the template by mistake.
        </p>
      </div>

      <div className="bmc-sch-builder-grid">
        <Input
          label="Open from"
          type="time"
          value={windowStart}
          disabled={templateDisabled}
          onChange={(e) => setWindowStart(e.target.value)}
        />
        <Input
          label="Open until"
          type="time"
          value={windowEnd}
          disabled={templateDisabled}
          onChange={(e) => setWindowEnd(e.target.value)}
        />
        <Select
          label="Visit length"
          value={String(sessionMinutes)}
          disabled={templateDisabled}
          onChange={(e) => setSessionMinutes(Number(e.target.value))}
        >
          {SESSION_OPTIONS.map((m) => (
            <option key={m} value={m}>
              {m} minutes
            </option>
          ))}
        </Select>
        <Select
          label="Break between visits"
          value={String(gapMinutes)}
          disabled={templateDisabled}
          onChange={(e) => setGapMinutes(Number(e.target.value))}
        >
          {GAP_OPTIONS.map((m) => (
            <option key={m} value={m}>
              {m === 0 ? 'None' : `${m} minutes`}
            </option>
          ))}
        </Select>
      </div>

      <div className="bmc-sch-switch-row">
        <span className="bmc-sch-switch-row__label" id="bmc-sch-breaks-switch-label">
          Add closed blocks (lunch, meetings, etc.)
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={breaksEnabled}
          aria-labelledby="bmc-sch-breaks-switch-label"
          className="bmc-sch-switch"
          disabled={templateDisabled}
          onClick={() => !templateDisabled && setBreaksEnabled((v) => !v)}
        >
          <span className="bmc-sch-switch__thumb" aria-hidden />
        </button>
      </div>

      {breaksEnabled && (
        <div className="bmc-sch-breaks">
          {plannedBreaks.map((b) => (
            <div key={b.key} className="bmc-sch-break-row">
              <Input
                label="From"
                type="time"
                value={b.start}
                disabled={templateDisabled}
                onChange={(e) => updateBreak(b.key, 'start', e.target.value)}
              />
              <Input
                label="Until"
                type="time"
                value={b.end}
                disabled={templateDisabled}
                onChange={(e) => updateBreak(b.key, 'end', e.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                onClick={() => removeBreak(b.key)}
                disabled={templateDisabled || plannedBreaks.length <= 1}
              >
                Remove
              </Button>
            </div>
          ))}
          <Button type="button" variant="ghost" onClick={addBreak} disabled={templateDisabled}>
            Add another block
          </Button>
        </div>
      )}

      <label className={`bmc-sch-toggle ${templateDisabled ? 'is-disabled' : ''}`}>
        <input
          type="checkbox"
          checked={replaceExisting}
          disabled={templateDisabled}
          onChange={(e) => setReplaceExisting(e.target.checked)}
        />
        <span>Replace existing slots for this day (recommended)</span>
      </label>

      {previewError && <p className="bmc-sch-msg is-error">{previewError}</p>}
      {generateMsg && <p className={`bmc-sch-msg ${generateMsg.includes('Saved') ? '' : 'is-error'}`}>{generateMsg}</p>}

      <div className="bmc-sch-builder-actions">
        <Button type="button" variant="ghost" loading={previewLoading} loadingLabel="Building…" onClick={runPreview}>
          Preview patient view
        </Button>
        <Button type="button" loading={generateBusy} loadingLabel="Saving…" onClick={runGenerate}>
          Save generated slots
        </Button>
      </div>

      <div className="bmc-sch-builder-next-day">
        <Button type="button" variant="ghost" onClick={addNextDayRow}>
          Add next day
        </Button>
        <p className="bmc-muted bmc-sch-builder-next-day__hint">
          Jumps to the next weekday ({nextWeekdayName(day)} after {day}) with a fresh form. Your previous day is already
          saved if you used Save; otherwise save first.
        </p>
      </div>

      {previewOpen && (
        <div className="bmc-sch-modal-root" role="dialog" aria-modal="true" aria-labelledby="bmc-sch-preview-title">
          <button type="button" className="bmc-sch-modal-backdrop" aria-label="Close preview" onClick={() => setPreviewOpen(false)} />
          <div className="bmc-sch-modal">
            <div className="bmc-sch-modal-head">
              <h3 id="bmc-sch-preview-title">Customer view</h3>
              <p className="bmc-muted">
                Next <strong>{day}</strong>: {previewDateLabel}. Times patients can request ({sessionMinutes}-minute visits,
                {gapMinutes ? ` ${gapMinutes} min between` : ' no gap between'}).
              </p>
              <button type="button" className="bmc-sch-modal-close" onClick={() => setPreviewOpen(false)}>
                ×
              </button>
            </div>
            {previewRows.length === 0 ? (
              <p className="bmc-muted">No slots — widen your hours or shorten breaks.</p>
            ) : (
              <ul className="bmc-sch-preview-slots">
                {customerSlotPreview.map(({ time, booked, durationMinutes }) => (
                  <li key={time}>
                    <span className={booked ? 'is-muted' : ''}>
                      {formatDisplayTime(time)}
                      {durationMinutes ? ` · ${durationMinutes} min` : ''}
                      {booked ? ' (past today)' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="bmc-sch-modal-foot">
              <Button type="button" variant="ghost" onClick={() => setPreviewOpen(false)}>
                Close
              </Button>
              <Button type="button" loading={generateBusy} loadingLabel="Saving…" onClick={runGenerate}>
                Save this schedule
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
