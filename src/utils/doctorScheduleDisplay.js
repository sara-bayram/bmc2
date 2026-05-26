/** Monday-first order for grouping recurring weekly rows */
export const WEEKDAY_ORDER = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export function groupSchedulesByWeekday(schedules) {
  const map = {};
  for (const s of schedules || []) {
    const d = s.available_day;
    if (!d) continue;
    if (!map[d]) map[d] = [];
    map[d].push(s);
  }
  return WEEKDAY_ORDER.filter((d) => map[d]?.length).map((d) => ({
    day: d,
    rows: [...map[d]].sort((a, b) => String(a.start_time).localeCompare(String(b.start_time))),
  }));
}

export function scheduleDaySummary(rows) {
  let blocks = 0;
  let windows = 0;
  for (const r of rows) {
    if ((r.slot_kind || 'window') === 'block') blocks += 1;
    else windows += 1;
  }
  const parts = [];
  if (blocks) parts.push(`${blocks} visit slot${blocks === 1 ? '' : 's'}`);
  if (windows) parts.push(`${windows} open window${windows === 1 ? '' : 's'}`);
  return parts.join(' · ') || `${rows.length} row${rows.length === 1 ? '' : 's'}`;
}

export function dayTimeSpan(rows) {
  if (!rows?.length) return '—';
  const sorted = [...rows].sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));
  return `${sorted[0].start_time}–${sorted[sorted.length - 1].end_time}`;
}
