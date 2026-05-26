import { format } from 'date-fns';

/** Legacy wide windows are split into this step size (minutes). */
export const WINDOW_SLOT_STEP_MINUTES = 30;

export function parseToMinutes(t) {
  const m = String(t).match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

export function formatMinutes(mins) {
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}

/**
 * Expand one schedule row into bookable start times.
 * block: one row = one visit starting at start_time (through end_time).
 * window: slice the range into WINDOW_SLOT_STEP_MINUTES chunks (legacy).
 */
export function slotsFromRange(start, end, slotKind) {
  const kind = slotKind || 'window';
  const a = parseToMinutes(start);
  const b = parseToMinutes(end);
  if (a == null || b == null || b <= a) return [];
  if (kind === 'block') {
    return [{ time: formatMinutes(a), durationMinutes: b - a }];
  }
  const out = [];
  for (let t = a; t + WINDOW_SLOT_STEP_MINUTES <= b; t += WINDOW_SLOT_STEP_MINUTES) {
    out.push({ time: formatMinutes(t), durationMinutes: WINDOW_SLOT_STEP_MINUTES });
  }
  return out;
}

export function slotsForDate(date, schedules, bookedSlots) {
  const weekday = format(date, 'EEEE');
  const ranges = (schedules || []).filter((s) => s.slot_status !== 'blocked' && s.available_day === weekday);
  const byTime = new Map();
  for (const r of ranges) {
    const parts = slotsFromRange(r.start_time, r.end_time, r.slot_kind);
    for (const p of parts) {
      if (!byTime.has(p.time)) byTime.set(p.time, p.durationMinutes);
    }
  }
  const dateKey = format(date, 'yyyy-MM-dd');
  const booked = new Set(bookedSlots[dateKey] || []);
  return [...byTime.entries()]
    .sort(([x], [y]) => x.localeCompare(y))
    .map(([time, durationMinutes]) => ({ time, booked: booked.has(time), durationMinutes }));
}

export function applyTodayCutoff(dateKey, slots, todayKey) {
  if (dateKey !== todayKey) return slots;
  const now = new Date();
  const nowM = now.getHours() * 60 + now.getMinutes();
  return slots.map((s) => {
    const startM = parseToMinutes(s.time);
    const past = startM != null && startM <= nowM;
    return { ...s, booked: s.booked || past };
  });
}

export function formatDisplayTime(hhmm) {
  const m = parseToMinutes(hhmm);
  if (m == null) return hhmm;
  const h24 = Math.floor(m / 60);
  const mi = m % 60;
  const am = h24 < 12;
  const h12 = h24 % 12 || 12;
  const suf = am ? 'AM' : 'PM';
  return `${h12}:${String(mi).padStart(2, '0')} ${suf}`;
}

export function scheduleSummary(schedules) {
  const open = (schedules || []).filter((s) => s.slot_status !== 'blocked');
  if (open.length === 0) return 'Hours not published yet.';
  const byDay = {};
  for (const s of open) {
    if (!byDay[s.available_day]) byDay[s.available_day] = [];
    byDay[s.available_day].push(s);
  }
  return Object.entries(byDay)
    .map(([day, rows]) => {
      const blocks = rows.filter((r) => (r.slot_kind || 'window') === 'block');
      const windows = rows.filter((r) => (r.slot_kind || 'window') === 'window');
      const label = day.slice(0, 3);
      if (blocks.length && !windows.length) {
        return `${label} · ${blocks.length} visit slot${blocks.length === 1 ? '' : 's'}`;
      }
      if (windows.length && !blocks.length) {
        return windows.map((s) => `${label} ${s.start_time}–${s.end_time}`).join(', ');
      }
      if (blocks.length && windows.length) {
        return `${label} · mixed (${blocks.length} fixed + ${windows.length} window${windows.length === 1 ? '' : 's'})`;
      }
      return `${label} (schedule)`;
    })
    .join(' · ');
}
