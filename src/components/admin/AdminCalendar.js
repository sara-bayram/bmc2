import React, { useEffect, useMemo, useState } from 'react';
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  isWeekend,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
} from 'date-fns';
import { adminApi } from '../../services/adminApi';
import { Card } from '../common/Card';
import { SkeletonLine } from '../common/Skeleton';
import './AdminCalendar.css';

function dayKey(d) {
  return format(d, 'yyyy-MM-dd');
}

const WEEK_OPTS = { weekStartsOn: 0 };

/**
 * @param {{ showRangeControl?: boolean }} props
 * When showRangeControl is false (e.g. Overview), the calendar is always week-based.
 * When true (Calendar tab), a dropdown switches between week and month views.
 */
export function AdminCalendar({ showRangeControl = false } = {}) {
  const [cursor, setCursor] = useState(() => new Date());
  const [rangeChoice, setRangeChoice] = useState('week');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const effectiveRange = showRangeControl ? rangeChoice : 'week';

  const monthAnchor = useMemo(() => startOfMonth(cursor), [cursor]);

  const weekDays = useMemo(() => {
    const ws = startOfWeek(cursor, WEEK_OPTS);
    const we = endOfWeek(cursor, WEEK_OPTS);
    return eachDayOfInterval({ start: ws, end: we });
  }, [cursor]);

  const monthGridDays = useMemo(() => {
    const ms = startOfMonth(cursor);
    const me = endOfMonth(cursor);
    return eachDayOfInterval({ start: startOfWeek(ms, WEEK_OPTS), end: endOfWeek(me, WEEK_OPTS) });
  }, [cursor]);

  const displayDays = effectiveRange === 'week' ? weekDays : monthGridDays;

  const calendarFetchKey = useMemo(() => {
    if (effectiveRange === 'week') {
      const keys = new Set();
      for (const d of weekDays) {
        keys.add(`${d.getFullYear()}-${d.getMonth() + 1}`);
      }
      return [...keys].sort().join('|');
    }
    return `${monthAnchor.getFullYear()}-${monthAnchor.getMonth() + 1}`;
  }, [effectiveRange, weekDays, monthAnchor]);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    const parts = calendarFetchKey.split('|').filter(Boolean);
    const queries = parts.map((p) => {
      const [y, m] = p.split('-').map(Number);
      return { year: y, month: m };
    });
    Promise.all(queries.map(({ year, month }) => adminApi.calendar(year, month)))
      .then((results) => {
        if (cancel) return;
        const seen = new Set();
        const appointments = [];
        for (const { data: d } of results) {
          for (const a of d.appointments || []) {
            const id = a._id?.toString?.() ?? String(a._id);
            if (!seen.has(id)) {
              seen.add(id);
              appointments.push(a);
            }
          }
        }
        const schedules = results[0]?.data?.schedules || [];
        setData({ appointments, schedules, fetchKey: calendarFetchKey });
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, [calendarFetchKey]);

  const weekRangeLabel = useMemo(() => {
    const a = weekDays[0];
    const b = weekDays[6];
    if (!a || !b) return '';
    if (a.getFullYear() === b.getFullYear()) {
      if (a.getMonth() === b.getMonth()) {
        return `${format(a, 'MMM d')} – ${format(b, 'd, yyyy')}`;
      }
      return `${format(a, 'MMM d')} – ${format(b, 'MMM d, yyyy')}`;
    }
    return `${format(a, 'MMM d, yyyy')} – ${format(b, 'MMM d, yyyy')}`;
  }, [weekDays]);

  const weekSpansMonths = useMemo(() => {
    const a = weekDays[0];
    const b = weekDays[6];
    if (!a || !b) return false;
    return a.getMonth() !== b.getMonth() || a.getFullYear() !== b.getFullYear();
  }, [weekDays]);

  const byDay = useMemo(() => {
    const m = {};
    if (!data?.appointments || data.fetchKey !== calendarFetchKey) return m;
    for (const a of data.appointments) {
      const k = dayKey(new Date(a.appointment_date));
      if (!m[k]) m[k] = [];
      m[k].push(a);
    }
    return m;
  }, [data, calendarFetchKey]);

  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setSelected(null);
  }, [cursor, effectiveRange]);

  function handleRangeSelect(e) {
    const v = e.target.value;
    setRangeChoice(v);
    if (v === 'month') {
      setCursor((c) => startOfMonth(c));
    }
  }

  function goPrev() {
    if (effectiveRange === 'week') {
      setCursor(subWeeks(cursor, 1));
    } else {
      setCursor(subMonths(monthAnchor, 1));
    }
  }

  function goNext() {
    if (effectiveRange === 'week') {
      setCursor(addWeeks(cursor, 1));
    } else {
      setCursor(addMonths(monthAnchor, 1));
    }
  }

  const toolbarTitle = effectiveRange === 'week' ? weekRangeLabel : format(monthAnchor, 'MMMM yyyy');
  const isRefreshing = loading && data?.fetchKey !== calendarFetchKey;
  const skeletonCells = effectiveRange === 'month' ? 42 : 7;

  const subtitle =
    effectiveRange === 'week'
      ? 'Appointments this week (all doctors)'
      : 'Appointments this month (all doctors)';

  if (loading && !data) {
    return (
      <Card title="Operations calendar" subtitle={subtitle}>
        <div className="bmc-cal-skeleton">
          {showRangeControl ? (
            <div className="bmc-cal-range-row">
              <label className="bmc-cal-range-label" htmlFor="bmc-cal-range-skel">
                View
              </label>
              <div className="bmc-cal-range-select bmc-cal-range-select--skeleton" id="bmc-cal-range-skel" />
            </div>
          ) : null}
          <SkeletonLine width="50%" />
          <div
            className={`bmc-cal-skeleton-grid${effectiveRange === 'month' ? ' bmc-cal-skeleton-grid--month' : ' bmc-cal-skeleton-grid--week'}`}
          >
            {Array.from({ length: skeletonCells }).map((_, i) => (
              <div key={i} className="bmc-cal-skeleton-cell" />
            ))}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card title="Operations calendar" subtitle={subtitle}>
      <div className="bmc-cal-root">
        {showRangeControl ? (
          <div className="bmc-cal-range-row">
            <label className="bmc-cal-range-label" htmlFor="bmc-cal-range">
              View
            </label>
            <select
              id="bmc-cal-range"
              className="bmc-cal-range-select"
              value={rangeChoice}
              onChange={handleRangeSelect}
              aria-label="Calendar view range"
            >
              <option value="week">By week</option>
              <option value="month">By month</option>
            </select>
          </div>
        ) : null}
        <div className="bmc-cal-toolbar">
          <button
            type="button"
            className="bmc-cal-nav"
            aria-label={effectiveRange === 'week' ? 'Previous week' : 'Previous month'}
            onClick={goPrev}
          >
            ←
          </button>
          <span className="bmc-cal-title">{toolbarTitle}</span>
          <button
            type="button"
            className="bmc-cal-nav"
            aria-label={effectiveRange === 'week' ? 'Next week' : 'Next month'}
            onClick={goNext}
          >
            →
          </button>
        </div>
        <div
          className={`bmc-cal-sheet${effectiveRange === 'week' ? ' bmc-cal-sheet--week' : ' bmc-cal-sheet--month'}${
            isRefreshing ? ' is-refreshing' : ''
          }`}
          aria-busy={isRefreshing}
        >
          <div className="bmc-cal-dow-row" role="row">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
              <div key={w} className="bmc-cal-dow" role="columnheader">
                {w}
              </div>
            ))}
          </div>
          <div className={`bmc-cal-cells${effectiveRange === 'month' ? ' bmc-cal-cells--month' : ''}`}>
            {displayDays.map((d) => {
              const k = dayKey(d);
              const list = byDay[k] || [];
              const today = isToday(d);
              const weekend = isWeekend(d);
              const muted = effectiveRange === 'month' && !isSameMonth(d, monthAnchor);
              const dateFmt = effectiveRange === 'week' && weekSpansMonths ? 'MMM d' : 'd';
              return (
                <button
                  key={k}
                  type="button"
                  className={`bmc-cal-cell ${muted ? 'is-muted' : ''} ${today ? 'is-today' : ''} ${
                    weekend && !muted ? 'is-weekend' : ''
                  } ${selected && isSameDay(d, selected) ? 'is-selected' : ''}`}
                  onClick={() => setSelected(d)}
                >
                  <span className="bmc-cal-date">{format(d, dateFmt)}</span>
                  {list.length > 0 ? <span className="bmc-cal-dots">{list.length}</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {selected && (
        <div className="bmc-cal-detail">
          <h4>{format(selected, 'EEEE, MMM d')}</h4>
          <ul>
            {(byDay[dayKey(selected)] || []).map((a) => (
              <li key={a._id}>
                <strong>{a.appointment_time}</strong> — {a.doctor_id?.first_name} {a.doctor_id?.last_name} with{' '}
                {a.patient_id?.first_name} {a.patient_id?.last_name}{' '}
                <span className="bmc-cal-status">({a.status})</span>
              </li>
            ))}
          </ul>
          {(!byDay[dayKey(selected)] || byDay[dayKey(selected)].length === 0) && <p className="bmc-cal-empty">No appointments.</p>}
        </div>
      )}
      <div className="bmc-cal-schedules">
        <h4>Recurring weekly availability (reference)</h4>
        <ul className="bmc-cal-sched-list">
          {(data?.schedules || []).slice(0, 40).map((s) => (
            <li key={s._id}>
              {s.doctor_id?.last_name}: {s.available_day} {s.start_time}–{s.end_time} ({s.slot_status})
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
