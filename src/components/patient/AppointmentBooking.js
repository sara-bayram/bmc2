import React, { useEffect, useMemo, useState } from 'react';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  isBefore,
  startOfDay,
  isToday,
} from 'date-fns';
import { patientApi } from '../../services/patientApi';
import { useToast } from '../../context/ToastContext';
import {
  applyTodayCutoff,
  formatDisplayTime,
  scheduleSummary,
  slotsForDate,
  WINDOW_SLOT_STEP_MINUTES,
} from '../../utils/bookingSlots';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { TextArea } from '../common/Input';
import { SkeletonLine } from '../common/Skeleton';
import './AppointmentBooking.css';

function doctorInitials(d) {
  const a = (d.first_name || '').trim().charAt(0);
  const b = (d.last_name || '').trim().charAt(0);
  const s = `${a}${b}`.toUpperCase();
  return s || '?';
}

export function AppointmentBooking({ doctor, onBooked }) {
  const { showSuccess, showError } = useToast();
  const [cursor, setCursor] = useState(() => new Date());
  const [availability, setAvailability] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);
  const [pickedTime, setPickedTime] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const year = cursor.getFullYear();
  const month = cursor.getMonth() + 1;

  useEffect(() => {
    setImgFailed(false);
  }, [doctor?._id]);

  useEffect(() => {
    if (!doctor?._id) return;
    let cancel = false;
    setLoading(true);
    setLoadError('');
    setAvailability(null);
    patientApi
      .doctorAvailability(doctor._id, { year, month })
      .then(({ data }) => {
        if (!cancel) setAvailability(data);
      })
      .catch((err) => {
        if (!cancel) {
          const m = err.response?.data?.message || 'Could not load availability';
          setLoadError(m);
          setAvailability(null);
          showError(m);
        }
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, [doctor?._id, year, month, showError]);

  useEffect(() => {
    setSelectedDay(null);
    setPickedTime(null);
  }, [doctor?._id, year, month]);

  const days = useMemo(() => {
    const sm = startOfMonth(cursor);
    const em = endOfMonth(cursor);
    return eachDayOfInterval({
      start: startOfWeek(sm, { weekStartsOn: 1 }),
      end: endOfWeek(em, { weekStartsOn: 1 }),
    });
  }, [cursor]);

  const todayStart = startOfDay(new Date());
  const todayKey = format(todayStart, 'yyyy-MM-dd');

  const selectedKey = selectedDay ? format(selectedDay, 'yyyy-MM-dd') : null;

  const slotRows = useMemo(() => {
    if (!selectedDay || !availability) return [];
    const raw = slotsForDate(selectedDay, availability.schedules, availability.booked_slots || {});
    return applyTodayCutoff(selectedKey, raw, todayKey);
  }, [selectedDay, availability, selectedKey, todayKey]);

  async function submit(e) {
    e.preventDefault();
    if (!doctor || !selectedKey || !pickedTime) return;
    setBusy(true);
    try {
      await patientApi.bookAppointment({
        doctor_id: doctor._id,
        appointment_date: selectedKey,
        appointment_time: pickedTime,
        reason: reason || '',
      });
      showSuccess('Request sent. You will receive email updates when the doctor responds.');
      onBooked?.();
    } catch (err) {
      showError(err.response?.data?.message || 'Booking failed');
    } finally {
      setBusy(false);
    }
  }

  if (!doctor) {
    return (
      <Card title="Book an appointment" subtitle="Choose a doctor from the directory first">
        <p className="bmc-muted">Use “Book appointment” next to a doctor in the list.</p>
      </Card>
    );
  }

  const rawImg = (doctor.profile_image || '').trim();
  const showImg = Boolean(rawImg) && !imgFailed;

  return (
    <Card
      className="bmc-book-card"
      title={`Book with Dr. ${doctor.first_name} ${doctor.last_name}`}
      subtitle="Choose a day with open spots, then pick a time below"
    >
      <div className="bmc-book-layout">
        <div className="bmc-book-main">
          <div className="bmc-book-hero">
            <div className="bmc-book-hero-avatar" aria-hidden>
              {showImg ? (
                <img src={rawImg} alt="" onError={() => setImgFailed(true)} />
              ) : (
                doctorInitials(doctor)
              )}
            </div>
            <div className="bmc-book-hero-text">
              <p className="bmc-book-hero-line">
                <span className="bmc-book-hero-name">
                  Dr. {doctor.first_name} {doctor.last_name}
                </span>
                <span className="bmc-book-hero-sep">·</span>
                <span className="bmc-book-hero-spec">{doctor.specialization || 'Physician'}</span>
              </p>
              <p className="bmc-book-hero-schedule">
                {loadError ? '—' : availability ? scheduleSummary(availability.schedules) : loading ? 'Loading hours…' : '—'}
              </p>
            </div>
          </div>

          {loadError && <p className="bmc-muted">{loadError}</p>}

          {loading && !availability ? (
            <div style={{ padding: '0.5rem 0' }}>
              <SkeletonLine width="40%" />
              <div className="bmc-book-cal-grid" style={{ marginTop: '1rem' }}>
                {Array.from({ length: 28 }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      minHeight: 48,
                      borderRadius: 10,
                      background: 'var(--surface-3)',
                    }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {availability?.schedules?.length === 0 && (
                <p className="bmc-muted" style={{ marginBottom: '0.75rem' }}>
                  This doctor has not published weekly hours yet, so no dates are selectable.
                </p>
              )}

              <div className="bmc-book-cal-wrap">
                <div className="bmc-book-toolbar">
                  <button
                    type="button"
                    className="bmc-book-nav"
                    aria-label="Previous month"
                    onClick={() => setCursor(new Date(year, month - 2, 1))}
                  >
                    ←
                  </button>
                  <span className="bmc-book-month-title">{format(cursor, 'MMMM yyyy')}</span>
                  <button type="button" className="bmc-book-nav" aria-label="Next month" onClick={() => setCursor(new Date(year, month, 1))}>
                    →
                  </button>
                </div>

                <div className="bmc-book-legend" aria-hidden>
                  <span className="lg-open">
                    <i /> Open spots
                  </span>
                  <span className="lg-full">
                    <i /> Fully booked
                  </span>
                  <span className="lg-none">
                    <i /> No hours
                  </span>
                </div>

                <div className="bmc-book-cal-sheet">
                  <div className="bmc-book-dow-row">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => (
                      <div key={w} className="bmc-book-dow">
                        {w}
                      </div>
                    ))}
                  </div>
                  <div className="bmc-book-cal-cells">
                {days.map((d) => {
                  const muted = !isSameMonth(d, cursor);
                  const weekend = (d.getDay() === 0 || d.getDay() === 6) && !muted;
                  const todayCell = isToday(d);
                  const past = isBefore(startOfDay(d), todayStart);
                  const daySlots = !past && !muted ? slotsForDate(d, availability?.schedules, availability?.booked_slots || {}) : [];
                  const dayKey = format(d, 'yyyy-MM-dd');
                  const daySlotRows = applyTodayCutoff(dayKey, daySlots, todayKey);
                  const hasOpen = daySlotRows.some((s) => !s.booked);
                  const hasAnySlot = daySlotRows.length > 0;
                  const disabled = past || muted || !hasOpen;
                  const freeTimes = daySlotRows.filter((s) => !s.booked).map((s) => s.time);
                  const inlineTimes = freeTimes.slice(0, 3);
                  const moreFree = freeTimes.length - inlineTimes.length;

                  return (
                    <button
                      key={dayKey}
                      type="button"
                      className={`bmc-book-cell ${muted ? 'is-muted' : ''} ${weekend ? 'is-weekend' : ''} ${
                        todayCell ? 'is-today' : ''
                      } ${past && !muted ? 'is-past' : ''} ${!past && !muted && hasAnySlot && !hasOpen ? 'is-full' : ''} ${
                        !past && !muted && !hasAnySlot ? 'is-no-hours' : ''
                      } ${hasOpen ? 'has-open' : ''} ${selectedDay && isSameDay(d, selectedDay) ? 'is-selected' : ''}`}
                      disabled={disabled}
                      onClick={() => {
                        setSelectedDay(d);
                        setPickedTime(null);
                      }}
                    >
                      <span className="bmc-book-cell-num">{format(d, 'd')}</span>
                      {hasOpen && inlineTimes.length > 0 && (
                        <span className="bmc-book-cell-times" aria-hidden>
                          {inlineTimes.map((t) => (
                            <span key={t} className="bmc-book-cell-time-pill">
                              {formatDisplayTime(t)}
                            </span>
                          ))}
                          {moreFree > 0 && <span className="bmc-book-cell-time-more">+{moreFree}</span>}
                        </span>
                      )}
                    </button>
                  );
                })}
                  </div>
                </div>
              </div>

              <div className="bmc-book-slots">
                <h4>Available times</h4>
                {!selectedDay ? (
                  <p className="bmc-muted">Select a date on the calendar.</p>
                ) : slotRows.length === 0 ? (
                  <p className="bmc-muted">No visit windows on this day. Try another date.</p>
                ) : (
                  <div className="bmc-book-slot-grid" role="list">
                    {slotRows.map(({ time, booked, durationMinutes }) => {
                      const durSuffix =
                        durationMinutes && durationMinutes !== WINDOW_SLOT_STEP_MINUTES
                          ? ` · ${durationMinutes} min`
                          : '';
                      const fullLabel = `${formatDisplayTime(time)}${durSuffix}`;
                      return (
                        <button
                          key={time}
                          type="button"
                          role="listitem"
                          disabled={booked}
                          aria-label={booked ? `${fullLabel}, unavailable` : undefined}
                          className={`bmc-book-slot ${booked ? 'is-booked' : 'is-free'} ${
                            pickedTime === time ? 'is-picked' : ''
                          }`}
                          onClick={() => {
                            if (!booked) setPickedTime(time);
                          }}
                        >
                          {pickedTime === time && !booked && (
                            <span className="bmc-book-slot-check" aria-hidden>
                              ✓
                            </span>
                          )}
                          <span className={`bmc-book-slot-time ${booked ? 'is-unavailable' : ''}`}>
                            {formatDisplayTime(time)}
                          </span>
                          {durSuffix ? (
                            <span className={`bmc-book-slot-dur ${booked ? 'is-dimmed' : ''}`}>{durSuffix}</span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <form className="bmc-book-form" onSubmit={submit}>
                <TextArea
                  label="Reason / notes (optional)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
                <Button type="submit" disabled={!selectedKey || !pickedTime} loading={busy} loadingLabel="Sending…">
                  Submit request
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
