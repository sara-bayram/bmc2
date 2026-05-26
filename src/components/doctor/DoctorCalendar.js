import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  isToday,
  isWeekend,
} from 'date-fns';
import { doctorApi } from '../../services/doctorApi';
import { dayTimeSpan, groupSchedulesByWeekday, scheduleDaySummary } from '../../utils/doctorScheduleDisplay';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { SkeletonLine } from '../common/Skeleton';
import '../admin/AdminCalendar.css';

function dayKey(d) {
  return format(d, 'yyyy-MM-dd');
}

export function DoctorCalendar() {
  const navigate = useNavigate();
  const [cursor, setCursor] = useState(() => new Date());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const year = cursor.getFullYear();
  const month = cursor.getMonth() + 1;

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    doctorApi
      .calendar(year, month)
      .then(({ data: d }) => {
        if (!cancel) setData(d);
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, [year, month]);

  const days = useMemo(() => {
    const ms = startOfMonth(cursor);
    const me = endOfMonth(cursor);
    return eachDayOfInterval({ start: startOfWeek(ms), end: endOfWeek(me) });
  }, [cursor]);

  const byDay = useMemo(() => {
    const m = {};
    if (!data?.appointments) return m;
    for (const a of data.appointments) {
      const k = dayKey(new Date(a.appointment_date));
      if (!m[k]) m[k] = [];
      m[k].push(a);
    }
    return m;
  }, [data]);

  const [selected, setSelected] = useState(null);

  const schedulesByDay = useMemo(() => groupSchedulesByWeekday(data?.schedules || []), [data?.schedules]);

  useEffect(() => {
    setSelected(null);
  }, [cursor]);

  if (loading && !data) {
    return (
      <Card title="My calendar" subtitle="Your bookings for the selected month">
        <div className="bmc-cal-skeleton">
          <SkeletonLine width="50%" />
          <div className="bmc-cal-skeleton-grid">
            {Array.from({ length: 28 }).map((_, i) => (
              <div key={i} className="bmc-cal-skeleton-cell" />
            ))}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card title="My calendar" subtitle="Tap a day to see patient bookings. Dots show how many visits that day.">
      <div className="bmc-cal-root">
        <div className="bmc-cal-toolbar">
          <button type="button" className="bmc-cal-nav" aria-label="Previous month" onClick={() => setCursor(new Date(year, month - 2, 1))}>
            ←
          </button>
          <span className="bmc-cal-title">{format(cursor, 'MMMM yyyy')}</span>
          <button type="button" className="bmc-cal-nav" aria-label="Next month" onClick={() => setCursor(new Date(year, month, 1))}>
            →
          </button>
        </div>
        <div className="bmc-cal-sheet">
          <div className="bmc-cal-dow-row" role="row">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
              <div key={w} className="bmc-cal-dow" role="columnheader">
                {w}
              </div>
            ))}
          </div>
          <div className="bmc-cal-cells">
            {days.map((d) => {
              const k = dayKey(d);
              const list = byDay[k] || [];
              const muted = !isSameMonth(d, cursor);
              const today = isToday(d);
              const weekend = isWeekend(d);
              return (
                <button
                  key={k}
                  type="button"
                  className={`bmc-cal-cell ${muted ? 'is-muted' : ''} ${today ? 'is-today' : ''} ${weekend && !muted ? 'is-weekend' : ''} ${selected && isSameDay(d, selected) ? 'is-selected' : ''}`}
                  onClick={() => setSelected(d)}
                >
                  <span className="bmc-cal-date">{format(d, 'd')}</span>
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
                <strong>{a.appointment_time}</strong> — {a.patient_id?.first_name} {a.patient_id?.last_name}
                {a.reason ? ` — ${a.reason}` : ''}{' '}
                <span className="bmc-cal-status">({a.status})</span>
              </li>
            ))}
          </ul>
          {(!byDay[dayKey(selected)] || byDay[dayKey(selected)].length === 0) && (
            <p className="bmc-cal-empty">No bookings this day.</p>
          )}
        </div>
      )}
      <div className="bmc-cal-schedules bmc-cal-schedules--doctor-week">
        <h4>Your weekly availability</h4>
        <p className="bmc-cal-schedules__hint bmc-muted">
          Grouped by weekday — same layout as Practice workspace → Schedule. Edit individual slots on each day’s page.
        </p>
        {(data?.schedules || []).length === 0 ? (
          <p className="bmc-cal-empty bmc-cal-schedules__empty">No slots yet — add them under Practice workspace → Schedule.</p>
        ) : (
          <ul className="bmc-cal-week-day-cards">
            {schedulesByDay.map(({ day, rows }) => (
              <li key={day} className="bmc-cal-week-day-card">
                <div className="bmc-cal-week-day-card__main">
                  <strong className="bmc-cal-week-day-card__name">{day}</strong>
                  <p className="bmc-muted bmc-cal-week-day-card__summary">{scheduleDaySummary(rows)}</p>
                  <p className="bmc-muted bmc-cal-week-day-card__span">About {dayTimeSpan(rows)}</p>
                </div>
                <Button
                  type="button"
                  onClick={() =>
                    navigate('/doctor/schedule/' + encodeURIComponent(day), {
                      state: { doctorDashboardTab: 'calendar' },
                    })
                  }
                >
                  Edit slots
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
