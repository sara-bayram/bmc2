const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

function toMinutes(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const mi = parseInt(m[2], 10);
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}

function toHHMM(mins) {
  const h = Math.floor(mins / 60) % 24;
  const mm = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function mergeIntervals(intervals) {
  if (!intervals.length) return [];
  const sorted = [...intervals].filter((i) => i[0] < i[1]).sort((a, b) => a[0] - b[0]);
  const out = [];
  let cs = sorted[0][0];
  let ce = sorted[0][1];
  for (let i = 1; i < sorted.length; i++) {
    const [s, e] = sorted[i];
    if (s <= ce) ce = Math.max(ce, e);
    else {
      out.push([cs, ce]);
      cs = s;
      ce = e;
    }
  }
  out.push([cs, ce]);
  return out;
}

function subtractWindow(windowStart, windowEnd, breaks) {
  const ws = toMinutes(windowStart);
  const we = toMinutes(windowEnd);
  if (ws == null || we == null || we <= ws) return [];
  const br = (breaks || [])
    .map((b) => {
      const s = toMinutes(b.start);
      const e = toMinutes(b.end);
      if (s == null || e == null || e <= s) return null;
      const bs = Math.max(s, ws);
      const be = Math.min(e, we);
      if (be <= bs) return null;
      return [bs, be];
    })
    .filter(Boolean);
  const merged = mergeIntervals(br);
  const segments = [];
  let cur = ws;
  for (const [bs, be] of merged) {
    if (bs > cur) segments.push([cur, bs]);
    cur = Math.max(cur, be);
  }
  if (cur < we) segments.push([cur, we]);
  return segments;
}

function fillSegment(segStart, segEnd, sessionMins, gapMins) {
  const slots = [];
  let t = segStart;
  const gap = Math.max(0, gapMins || 0);
  while (t + sessionMins <= segEnd) {
    slots.push({ start_time: toHHMM(t), end_time: toHHMM(t + sessionMins) });
    t += sessionMins + gap;
  }
  return slots;
}

function validateParams(body) {
  const {
    available_day,
    window_start,
    window_end,
    session_minutes,
    gap_minutes,
    planned_breaks,
  } = body;
  if (!available_day || !WEEKDAYS.includes(available_day)) {
    throw new Error('available_day must be a full weekday name (e.g. Monday)');
  }
  if (!window_start || !window_end) {
    throw new Error('window_start and window_end are required (HH:MM)');
  }
  const sm = Number(session_minutes);
  const gm = gap_minutes === undefined || gap_minutes === '' ? 0 : Number(gap_minutes);
  if (!Number.isFinite(sm) || sm < 5 || sm > 240) {
    throw new Error('session_minutes must be between 5 and 240');
  }
  if (!Number.isFinite(gm) || gm < 0 || gm > 120) {
    throw new Error('gap_minutes must be between 0 and 120');
  }
  if (planned_breaks != null && !Array.isArray(planned_breaks)) {
    throw new Error('planned_breaks must be an array of { start, end }');
  }
  for (const br of planned_breaks || []) {
    if (!br || typeof br.start !== 'string' || typeof br.end !== 'string') {
      throw new Error('Each planned break needs start and end times');
    }
  }
  const ws = toMinutes(window_start);
  const we = toMinutes(window_end);
  if (ws == null || we == null || we <= ws) {
    throw new Error('Working window is invalid — end must be after start');
  }
  return { sm, gm };
}

/**
 * Build block-style schedule rows (one bookable visit per row).
 */
function generateScheduleSlots(body) {
  validateParams(body);
  const { available_day, window_start, window_end, session_minutes, gap_minutes, planned_breaks = [] } = body;
  const sm = Number(session_minutes);
  const gm = gap_minutes === undefined || gap_minutes === '' ? 0 : Number(gap_minutes);
  const segments = subtractWindow(window_start, window_end, planned_breaks);
  const all = [];
  for (const [a, b] of segments) {
    all.push(...fillSegment(a, b, sm, gm));
  }
  return all.map((slot) => ({
    available_day,
    start_time: slot.start_time,
    end_time: slot.end_time,
    slot_status: 'open',
    slot_kind: 'block',
  }));
}

module.exports = {
  WEEKDAYS,
  generateScheduleSlots,
  toMinutes,
  toHHMM,
};
