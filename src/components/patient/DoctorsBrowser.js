import React, { useEffect, useState } from 'react';
import { patientApi } from '../../services/patientApi';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { SkeletonBlock } from '../common/Skeleton';
import './DoctorsBrowser.css';

function doctorInitials(d) {
  const a = (d.first_name || '').trim().charAt(0);
  const b = (d.last_name || '').trim().charAt(0);
  const s = `${a}${b}`.toUpperCase();
  return s || '?';
}

function DoctorAvatar({ doctor, variant = 'list' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const raw = (doctor.profile_image || '').trim();
  const showImg = Boolean(raw) && !imgFailed;
  const isDetail = variant === 'detail';
  const name = `Dr. ${doctor.first_name || ''} ${doctor.last_name || ''}`.trim();

  return (
    <div
      className={isDetail ? 'bmc-doc-detail-avatar' : 'bmc-doc-row-avatar'}
      aria-hidden={isDetail ? undefined : true}
    >
      {showImg ? (
        <img
          src={raw}
          alt={isDetail ? `Portrait of ${name}` : ''}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className={isDetail ? 'bmc-doc-detail-avatar-initials' : 'bmc-doc-row-avatar-initials'}>
          {doctorInitials(doctor)}
        </span>
      )}
    </div>
  );
}

function qualificationToCredentialPills(raw) {
  if (!raw || typeof raw !== 'string') return [];
  let parts = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) return raw.trim() ? [raw.trim()] : [];
  if (parts.length === 1) {
    const one = parts[0];
    if (one.includes(' · ')) parts = one.split(' · ').map((s) => s.trim()).filter(Boolean);
    else if (one.includes(' | ')) parts = one.split(' | ').map((s) => s.trim()).filter(Boolean);
  }
  return parts;
}

function DoctorProfileHighlights({ doctor }) {
  const rows = [];
  const credPills = qualificationToCredentialPills(doctor.qualification);
  const ri = (doctor.research_interests || '').trim();
  const phone = (doctor.phone || '').trim();
  const email = (doctor.email || '').trim();
  if (credPills.length > 0) {
    rows.push({
      label: 'Credentials',
      value: (
        <ul className="bmc-doc-cred-pills">
          {credPills.map((t, i) => (
            <li key={`${i}-${t.slice(0, 24)}`} className="bmc-doc-cred-pill">
              {t}
            </li>
          ))}
        </ul>
      ),
    });
  }
  if (ri) rows.push({ label: 'Clinical & research focus', value: ri });
  if (phone) rows.push({ label: 'Phone', value: <a href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a> });
  if (email) rows.push({ label: 'Email', value: <a href={`mailto:${email}`}>{email}</a> });

  if (rows.length === 0) return null;

  return (
    <>
      <h4 className="bmc-doc-section-title">Profile highlights</h4>
      <dl className="bmc-doc-highlights">
        {rows.map(({ label, value }) => (
          <React.Fragment key={label}>
            <dt className="bmc-doc-highlight-label">{label}</dt>
            <dd className="bmc-doc-highlight-value">{value}</dd>
          </React.Fragment>
        ))}
      </dl>
    </>
  );
}

export function DoctorsBrowser({ onPickDoctor, initialSpecialty = '', initialSearch = '' }) {
  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(initialSearch);
  const [specialty, setSpecialty] = useState(initialSpecialty);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    if (initialSearch) setQ(initialSearch);
    if (initialSpecialty) setSpecialty(initialSpecialty);
  }, [initialSpecialty, initialSearch]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([patientApi.doctors(), patientApi.specialties()])
      .then(([drRes, spRes]) => {
        if (!cancelled) {
          setDoctors(drRes.data);
          setSpecialties(Array.isArray(spRes.data) ? spRes.data : []);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function openDoctor(id) {
    const { data } = await patientApi.doctorProfile(id);
    setDetail(data);
  }

  const filtered = doctors.filter((d) => {
    if (specialty) {
      const spec = (d.specialization || '').trim();
      if (spec !== specialty) return false;
    }
    const s = `${d.first_name} ${d.last_name} ${d.specialization} ${d.email}`.toLowerCase();
    return s.includes(q.toLowerCase());
  });

  if (loading) {
    return (
      <div className="bmc-doc-browser">
        <Card title="Find a doctor" subtitle="Browse approved physicians and their research feed">
          <SkeletonBlock lines={6} />
        </Card>
      </div>
    );
  }

  return (
    <div className="bmc-doc-browser">
      <Card title="Find a doctor" subtitle="Browse approved physicians and their research feed">
        <div className="bmc-doc-filters">
          <input
            className="bmc-search"
            placeholder="Search by name, specialty, or email…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search doctors"
          />
          <label className="bmc-doc-specialty-label">
            <span className="bmc-doc-specialty-label-text">Specialty</span>
            <select
              className="bmc-doc-specialty"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              aria-label="Filter by specialty"
            >
              <option value="">All specialties</option>
              {specialties.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="No matches" hint="Try a different search." />
        ) : (
          <ul className="bmc-doc-list">
            {filtered.map((d) => {
              const profileOpen =
                Boolean(detail?.doctor) && String(detail.doctor._id) === String(d._id);
              return (
              <li key={d._id} className="bmc-doc-row">
                <div className="bmc-doc-row-info">
                  <DoctorAvatar doctor={d} variant="list" />
                  <div className="bmc-doc-row-text">
                    <strong>
                      Dr. {d.first_name} {d.last_name}
                    </strong>
                    <div className="bmc-doc-meta">{d.specialization || 'General'}</div>
                  </div>
                </div>
                <div className="bmc-doc-actions">
                  <Button
                    type="button"
                    variant="ghost"
                    className={profileOpen ? 'bmc-doc-profile-btn--open' : ''}
                    aria-pressed={profileOpen}
                    onClick={() => openDoctor(d._id)}
                  >
                    View profile & feed
                  </Button>
                  <Button type="button" onClick={() => onPickDoctor(d)}>
                    Book appointment
                  </Button>
                </div>
              </li>
            );
            })}
          </ul>
        )}
      </Card>
      {detail && (
        <Card>
          <div className="bmc-doc-detail-head">
            <DoctorAvatar doctor={detail.doctor} variant="detail" />
            <div className="bmc-doc-detail-head-text">
              <h3 className="bmc-doc-detail-name">
                Dr. {detail.doctor.first_name} {detail.doctor.last_name}
              </h3>
              <p className="bmc-doc-detail-spec">{detail.doctor.specialization || 'General practice'}</p>
              {detail.doctor.is_featured ? (
                <span className="bmc-doc-featured-badge">Featured physician</span>
              ) : null}
            </div>
          </div>

          <DoctorProfileHighlights doctor={detail.doctor} />

          <h4 className="bmc-doc-section-title">About</h4>
          <p className="bmc-doc-bio">{detail.doctor.bio || 'No bio provided.'}</p>

          <h4 className="bmc-doc-section-title">Research & posts</h4>
          {detail.research_feed.length === 0 ? (
            <EmptyState title="No posts yet" />
          ) : (
            <ul className="bmc-feed">
              {detail.research_feed.map((p) => (
                <li key={p._id}>
                  <strong>{p.title}</strong>
                  <span className="bmc-feed-cat">{p.category}</span>
                  <p>{p.content}</p>
                </li>
              ))}
            </ul>
          )}
          <div className="bmc-doc-detail-footer">
            <Button type="button" variant="ghost" onClick={() => setDetail(null)}>
              Close
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
