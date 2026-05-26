const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function toMinutes(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const mi = parseInt(m[2], 10);
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}

/**
 * Client-side checks before calling schedule preview/generate APIs.
 * @returns {{ ok: true } | { ok: false, message: string }}
 */
export function validateScheduleBuilderPayload(body) {
  const {
    available_day,
    window_start,
    window_end,
    session_minutes,
    gap_minutes,
    planned_breaks,
  } = body || {};

  if (!available_day || !WEEKDAYS.includes(available_day)) {
    return { ok: false, message: 'Pick a valid day.' };
  }
  if (!window_start || !window_end) {
    return { ok: false, message: 'Open from and Open until are required.' };
  }

  const sm = Number(session_minutes);
  const gm = gap_minutes === undefined || gap_minutes === '' ? 0 : Number(gap_minutes);

  if (!Number.isFinite(sm) || sm < 5 || sm > 240) {
    return { ok: false, message: 'Visit length must be between 5 and 240 minutes.' };
  }
  if (!Number.isFinite(gm) || gm < 0 || gm > 120) {
    return { ok: false, message: 'Break between visits must be between 0 and 120 minutes.' };
  }

  const ws = toMinutes(window_start);
  const we = toMinutes(window_end);
  if (ws == null || we == null || we <= ws) {
    return { ok: false, message: 'Working hours must have an end time after the start time.' };
  }

  const windowMins = we - ws;
  if (sm > windowMins) {
    return { ok: false, message: 'Visit length is longer than your working window. Widen your hours or shorten visits.' };
  }

  const breaks = Array.isArray(planned_breaks) ? planned_breaks : [];
  for (const br of breaks) {
    if (!br || typeof br.start !== 'string' || typeof br.end !== 'string') {
      return { ok: false, message: 'Each closed block needs a start and end time.' };
    }
    const bs = toMinutes(br.start);
    const be = toMinutes(br.end);
    if (bs == null || be == null || be <= bs) {
      return { ok: false, message: 'Each closed block must end after it starts.' };
    }
    const inner = Math.max(bs, ws);
    const outer = Math.min(be, we);
    if (outer <= inner) {
      return {
        ok: false,
        message: 'A closed block does not overlap your working window. Fix the block or your open hours.',
      };
    }
  }

  return { ok: true };
}
