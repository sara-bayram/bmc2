import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { landingDefaults } from '../data/landingDefaults';
import { publicApi } from '../services/publicApi';
import { ThemeToggle } from '../components/layout/ThemeToggle';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import './LandingPage.css';

const LANDING_BOOKING_STORAGE_KEY = 'bmc_landing_booking';

const IMG = {
  aboutCare: `${process.env.PUBLIC_URL || ''}/assets/about.png`,
  modernTech: `${process.env.PUBLIC_URL || ''}/assets/modern.png`,
};

const HERO_AUTO_MS = 5500;

function FeatureIconSpecialised() {
  return (
    <svg
      className="bmc-lp-feature__svg"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        rx="3.25"
        stroke="currentColor"
        strokeWidth="1.65"
      />
      <path
        d="M12 8.75v6.5M8.75 12h6.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FeatureIcon247() {
  return (
    <svg
      className="bmc-lp-feature__svg"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <circle cx="12" cy="12" r="8.75" stroke="currentColor" strokeWidth="1.65" />
      <path
        d="M12 7.25V12l3.5 2.25"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 3.5v1.5M12 19v1.5M3.5 12h1.5M19 12h1.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FeatureIconResults() {
  return (
    <svg
      className="bmc-lp-feature__svg"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <rect
        x="3.25"
        y="4.25"
        width="17.5"
        height="13.5"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.65"
      />
      <path d="M3.25 9.25h17.5" stroke="currentColor" strokeWidth="1.65" />
      <path
        d="M8 14.5l2 2 3.5-4"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 19.75h8M12 17v2.75"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  );
}

function normalizeHeroSlides(hero) {
  const d = landingDefaults.hero.slides;
  const raw = hero?.slides;
  const out = [];
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length && out.length < 4; i++) {
      out.push({ image_url: raw[i]?.image_url || d[out.length].image_url });
    }
  }
  if (out.length === 0 && hero?.image_url) {
    out.push({ image_url: hero.image_url });
  }
  while (out.length < 4) {
    out.push({ image_url: d[out.length].image_url });
  }
  return out.slice(0, 4);
}

function HeroVisual({ slides }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const sig = useMemo(() => slides.map((s) => s.image_url).join('|'), [slides]);

  useEffect(() => {
    setIdx(0);
  }, [sig]);

  useEffect(() => {
    if (n <= 1 || paused) return undefined;
    const t = setInterval(() => setIdx((i) => (i + 1) % n), HERO_AUTO_MS);
    return () => clearInterval(t);
  }, [n, paused]);

  return (
    <div
      className="bmc-lp-hero__visual"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="bmc-lp-hero__blob" aria-hidden />
      <div
        className="bmc-lp-hero__slider-view"
        aria-roledescription="carousel"
        aria-label="Featured images"
      >
        <div className="bmc-lp-hero__slider-track" style={{ transform: `translateX(-${idx * 25}%)` }}>
          {slides.map((s, i) => (
            <div key={`${s.image_url}-${i}`} className="bmc-lp-hero__slider-slide">
              <img className="bmc-lp-hero__img" src={s.image_url} alt="" width={480} height={600} />
            </div>
          ))}
        </div>
      </div>
      <div className="bmc-lp-hero__social" role="tablist" aria-label="Hero slide">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === idx}
            aria-label={`Show slide ${i + 1} of ${n}`}
            className={`bmc-lp-hero__social-dot ${i === idx ? 'is-active' : ''}`}
            onClick={() => setIdx(i)}
          />
        ))}
      </div>
    </div>
  );
}

const SERVICE_CARD_TONES = ['blue', 'cream', 'mint'];
const VISIBLE_SERVICE_SLOTS = 3;

function normalizeLandingServices(lp) {
  const defaults = landingDefaults.services;
  const raw = Array.isArray(lp?.services) && lp.services.length > 0 ? lp.services : defaults;
  const mapped = raw.map((s, i) => {
    const d = defaults[i % defaults.length];
    const tone = SERVICE_CARD_TONES.includes(s?.tone) ? s.tone : d.tone || SERVICE_CARD_TONES[i % SERVICE_CARD_TONES.length];
    const title = String(s?.title ?? '').trim() || d.title;
    const body = String(s?.body ?? '').trim() || d.body;
    const read_more_url = String(s?.read_more_url ?? '').trim() || d.read_more_url || '/login';
    return { title, body, tone, read_more_url };
  });
  const filtered = mapped.filter((s) => s.title && s.body);
  return filtered.length > 0 ? filtered : defaults;
}

/** One row per approved-doctor specialty; tones cycle like the static cards. */
function servicesFromLiveSpecialties(names) {
  const out = [];
  for (let i = 0; i < names.length; i++) {
    const title = String(names[i] ?? '').trim();
    if (!title) continue;
    const tone = SERVICE_CARD_TONES[i % SERVICE_CARD_TONES.length];
    const body = `Connect with our approved ${title} clinicians — open the directory to find someone and book a visit.`;
    out.push({ title, body, tone, specialtyKey: title });
  }
  return out;
}

function FooterQuickLink({ label, href }) {
  if (href.startsWith('/')) {
    return (
      <Link className="bmc-lp-footer__link" to={href}>
        {label}
      </Link>
    );
  }
  return (
    <a className="bmc-lp-footer__link" href={href}>
      {label}
    </a>
  );
}

function OutOrInLink({ href, className, children }) {
  const to = href || '/';
  if (/^https?:\/\//i.test(to)) {
    return (
      <a href={to} className={className} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  );
}

function IconSearch() {
  return (
    <svg className="bmc-lp-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm10 2-4.35-4.35"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconCart() {
  return (
    <svg className="bmc-lp-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 6h15l-1.5 9h-12L6 6Zm0 0L5 3H2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="20" r="1.5" fill="currentColor" />
      <circle cx="18" cy="20" r="1.5" fill="currentColor" />
    </svg>
  );
}

const FAQ_ITEMS = [
  {
    q: 'How do I book an appointment?',
    a:
      'Use the quick booking strip on the home page to pick a location and specialty, then sign in (or create a patient account). From your patient portal, open the doctor directory, choose a clinician, and submit a visit request.',
  },
  {
    q: 'Do I need an account?',
    a:
      'Yes. Patients register once so we can keep your appointments, messages, and records in one secure place. Staff and clinicians use separate sign-in flows.',
  },
  {
    q: 'How do I view labs or documents?',
    a:
      'After you log in as a patient, use the Records area in your portal. What you see depends on what your care team has shared with you.',
  },
  {
    q: 'Is my information secure?',
    a:
      'BMC is built around role-based access and audit-friendly workflows. Always log out on shared devices and use a strong password.',
  },
  {
    q: 'How can providers join BMC?',
    a:
      'Clinicians can start from the Career / doctor registration path on the site. Your profile is reviewed before you appear in the public directory.',
  },
  {
    q: 'What if I have an emergency?',
    a:
      'This site is not for emergencies. Call your local emergency number or go to the nearest emergency department. Use the contact block on our home page only for non-urgent coordination.',
  },
];

const FOOTER_QUICK_LINKS = [
  { label: 'About us', href: '#departments' },
  { label: 'Our mission', href: '#mission' },
  { label: 'Our services', href: '#patients' },
  { label: 'Blogs & news', href: '#news' },
  { label: 'Contact us', href: '#contact' },
  { label: 'FAQ', href: '#faq' },
];

const FOOTER_SERVICE_FALLBACK = [
  'Pediatrics',
  'Dermatology',
  'Cardiology',
  'Psychological',
  'Surgery',
  'Family medicine',
];

const FOOTER_SERVICES_MAX = 8;

const FOOTER_SOCIAL = [
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    label: 'X (Twitter)',
    href: 'https://twitter.com/',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M18.244 2.25h3.204l-7.884 8.855 9.104 10.645h-7.22l-5.96-6.918-6.82 6.918H2.25l8.43-9.516L2.25 2.25h7.22l5.38 6.213 6.394-6.213z" />
      </svg>
    ),
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
];

/** Soft glows + specks for plain slabs (DOM layer — reliable stacking vs pseudo-elements). */
function PlainSlabDecor() {
  return (
    <div className="bmc-lp-slab-decor" aria-hidden>
      <div className="bmc-lp-slab-decor__blobs">
        <span className="bmc-lp-slab-decor__blob bmc-lp-slab-decor__blob--1" />
        <span className="bmc-lp-slab-decor__blob bmc-lp-slab-decor__blob--2" />
        <span className="bmc-lp-slab-decor__blob bmc-lp-slab-decor__blob--3" />
      </div>
      <div className="bmc-lp-slab-decor__specks" />
    </div>
  );
}

export function LandingPage() {
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();
  const { isPatient, loading: authLoading } = useAuth();
  const [lp, setLp] = useState(landingDefaults);
  const [featuredTeam, setFeaturedTeam] = useState([]);
  const [liveSpecialties, setLiveSpecialties] = useState([]);
  const [serviceIdx, setServiceIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [bookingName, setBookingName] = useState('');
  const [bookingLocation, setBookingLocation] = useState('');
  const [bookingService, setBookingService] = useState('');
  const [faqOpen, setFaqOpen] = useState({});

  const toggleFaq = (key) => {
    setFaqOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    if (window.location.hash === '#faq') {
      const t = window.setTimeout(() => {
        document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 0);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, []);

  useEffect(() => {
    let cancelled = false;
    publicApi
      .siteContent()
      .then(({ data }) => {
        if (!cancelled && data?.content) setLp(data.content);
        //if (!cancelled && Array.isArray(data?.featured_team)) setFeaturedTeam(data.featured_team);
        if (!cancelled && Array.isArray(data?.live_specialties)) setLiveSpecialties(data.live_specialties);
      })
      .catch(() => {
        if (!cancelled) showError('Could not load live site content. Showing defaults.');
      });
    return () => {
      cancelled = true;
    };
  }, [showError]);

  function onNewsletterSubmit(e) {
    e.preventDefault();
    const raw = newsletterEmail.trim();
    if (!raw) {
      showError('Enter your email to subscribe.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
      showError('Enter a valid email address.');
      return;
    }
    showSuccess('Thanks — you are on the list.');
    setNewsletterEmail('');
  }

  const bb = lp.booking_bar || landingDefaults.booking_bar;
  const locationOptions = bb.location_options || landingDefaults.booking_bar.location_options;
  const serviceOptions = useMemo(() => {
    if (liveSpecialties.length > 0) {
      return liveSpecialties.map((s) => ({ value: s, label: s }));
    }
    return bb.service_options || landingDefaults.booking_bar.service_options;
  }, [liveSpecialties, bb.service_options]);
  const heroSlides = useMemo(() => normalizeHeroSlides(lp.hero), [lp.hero]);
  const servicesList = useMemo(() => {
    if (liveSpecialties.length > 0) {
      const fromApi = servicesFromLiveSpecialties(liveSpecialties);
      if (fromApi.length > 0) return fromApi;
    }
    return normalizeLandingServices(lp);
  }, [liveSpecialties, lp]);
  const servicesSig = useMemo(
    () => servicesList.map((s) => `${s.title}|${s.body}|${s.tone}|${s.specialtyKey || ''}`).join('\n'),
    [servicesList]
  );
  const serviceVisibleSlots = useMemo(() => {
    const n = servicesList.length;
    if (n <= 0) return 0;
    return Math.min(VISIBLE_SERVICE_SLOTS, n);
  }, [servicesList.length]);

  const footerServiceRows = useMemo(() => {
    if (servicesList.length > 0) return servicesList.slice(0, FOOTER_SERVICES_MAX);
    return FOOTER_SERVICE_FALLBACK.map((title) => ({ title, specialtyKey: null }));
  }, [servicesList]);
  const teamRow = useMemo(() => {
    if (featuredTeam.length > 0) return featuredTeam;
    return lp.team || [];
  }, [featuredTeam, lp.team]);

  useEffect(() => {
    setServiceIdx(0);
  }, [servicesSig]);

  const shiftServices = (dir) => {
    setServiceIdx((i) => {
      const n = servicesList.length;
      if (n <= 0) return 0;
      return (i + dir + n) % n;
    });
  };

  function goToAppointmentFlow() {
    if (authLoading) return;
    if (isPatient) {
      navigate('/patient');
    } else {
      navigate('/login', { state: { from: 'landing-appointment' } });
    }
  }

  function scrollToNewsletter() {
    document.getElementById('newsletter')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function goToSpecialty(specialty) {
    if (authLoading) return;
    const svc = String(specialty || '').trim();
    if (!svc) {
      goToAppointmentFlow();
      return;
    }
    try {
      sessionStorage.setItem(
        LANDING_BOOKING_STORAGE_KEY,
        JSON.stringify({
          name: '',
          location: '',
          locationLabel: '',
          specialty: svc,
        })
      );
    } catch {
      showError('Could not continue. Try again.');
      return;
    }
    if (isPatient) {
      showSuccess('Opening the directory filtered for this specialty.');
      navigate('/patient');
    } else {
      navigate('/login', { state: { from: 'landing-service', specialty: svc } });
    }
  }

  function onBookingSubmit(e) {
    e.preventDefault();
    if (authLoading) return;
    const name = bookingName.trim();
    const loc = bookingLocation.trim();
    const svc = bookingService.trim();
    if (!loc) {
      showError('Choose a location.');
      return;
    }
    if (!svc) {
      showError('Choose a specialty or service.');
      return;
    }
    const locMeta = locationOptions.find((o) => o.value === loc);
    try {
      sessionStorage.setItem(
        LANDING_BOOKING_STORAGE_KEY,
        JSON.stringify({
          name,
          location: loc,
          locationLabel: locMeta?.label || loc,
          specialty: svc,
        })
      );
    } catch {
      showError('Could not save your booking preferences. Try again.');
      return;
    }
    if (isPatient) {
      showSuccess('Opening your doctor directory with your selections.');
      navigate('/patient');
    } else {
      navigate('/login', { state: { from: 'landing-booking' } });
    }
  }

  return (
    <div className="bmc-lp">
      <header className="bmc-lp-header">
        <div className="bmc-lp-inner bmc-lp-header__row">
          <Link to="/" className="bmc-lp-logo">
            <span className="bmc-lp-logo__mark" aria-hidden />
            <span className="bmc-lp-logo__text">BMC.</span>
          </Link>
          <nav className="bmc-lp-nav" aria-label="Primary">
            <a href="#home">Home</a>
            <a href="#departments">Department</a>
            <a href="#patients">Patients</a>
            <a href="#news">Blog</a>
            <a href="#faq">FAQ</a>
            <a href="#footer">Pages</a>
          </nav>
          <div className="bmc-lp-header__tools">
            {/* <button type="button" className="bmc-lp-icon-btn" aria-label="Search">
              <IconSearch />
            </button> */}
            {/* <button type="button" className="bmc-lp-icon-btn bmc-lp-icon-btn--cart" aria-label="Cart">
              <IconCart />
              <span className="bmc-lp-cart-badge">0</span>
            </button> */}
            <ThemeToggle />
            <button
              type="button"
              className="bmc-lp-btn-outline"
              onClick={goToAppointmentFlow}
              disabled={authLoading}
            >
              Login 
            </button>
          </div>
        </div>
      </header>

      <main id="home">
        <section className="bmc-lp-hero bmc-lp-plain-slab">
          <PlainSlabDecor />
          <div className="bmc-lp-inner bmc-lp-hero__grid">
            <div className="bmc-lp-hero__copy">
              <p className="bmc-lp-kicker">We are here for you</p>
              <h1 className="bmc-lp-hero__title">What makes us better, makes you better.</h1>
              <p className="bmc-lp-lead">
                One calm place for patients, clinicians, and administrators — appointments, records, and follow-ups
                without friction. Built for clarity, secured for trust.
              </p>
              <div className="bmc-lp-hero__actions">
                <button type="button" className="bmc-lp-btn-primary" onClick={goToAppointmentFlow} disabled={authLoading}>
                  Make appointment
                </button>
                <button type="button" className="bmc-lp-play" aria-label="Play intro video">
                  <span className="bmc-lp-play__tri" />
                </button>
              </div>
            </div>
            <HeroVisual slides={heroSlides} />
          </div>

          <form className="bmc-lp-booking" onSubmit={onBookingSubmit} aria-label="Quick booking">
            {/*<div className="bmc-lp-inner bmc-lp-booking__row">
              <label className="bmc-lp-field">
                <span className="bmc-lp-field__icon" aria-hidden>
                  ◎
                </span>
                <input
                  type="text"
                  name="name"
                  placeholder={bb.name_placeholder}
                  autoComplete="name"
                  value={bookingName}
                  onChange={(e) => setBookingName(e.target.value)}
                />
              </label>
              <label className="bmc-lp-field">
                <span className="bmc-lp-field__icon" aria-hidden>
                  ⌖
                </span>
                <select
                  name="location"
                  value={bookingLocation}
                  onChange={(e) => setBookingLocation(e.target.value)}
                >
                  <option value="" disabled>
                    {bb.location_placeholder}
                  </option>
                  {locationOptions.map((o) => (
                    <option key={`${o.value}-${o.label}`} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="bmc-lp-field">
                <select
                  name="service"
                  value={bookingService}
                  onChange={(e) => setBookingService(e.target.value)}
                >
                  <option value="" disabled>
                    {bb.service_placeholder}
                  </option>
                  {serviceOptions.map((o) => (
                    <option key={`${o.value}-${o.label}`} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="bmc-lp-btn-book" disabled={authLoading}>
                Book now
              </button>
            </div> */}
          </form>
        </section>

        <div className="bmc-lp-band bmc-lp-plain-slab">
          <PlainSlabDecor />
        <section className="bmc-lp-features">
          <div className="bmc-lp-inner bmc-lp-features__grid">
            <article className="bmc-lp-feature">
              <div className="bmc-lp-feature__icon bmc-lp-feature__icon--amber" aria-hidden>
                <FeatureIconSpecialised />
              </div>
              <h3>Specialised service</h3>
              <p>Protocols and pathways that keep every visit purposeful and human.</p>
            </article>
            <article className="bmc-lp-feature">
              <div className="bmc-lp-feature__icon bmc-lp-feature__icon--teal" aria-hidden>
                <FeatureIcon247 />
              </div>
              <h3>24/7 advanced care</h3>
              <p>After-hours triage, on-call routing, and clear escalation when minutes matter.</p>
            </article>
            <article className="bmc-lp-feature">
              <div className="bmc-lp-feature__icon bmc-lp-feature__icon--indigo" aria-hidden>
                <FeatureIconResults />
              </div>
              <h3>Get results online</h3>
              <p>Private portals for labs, imaging summaries, and prescriptions you can act on.</p>
            </article>
          </div>
        </section>

        <section className="bmc-lp-about" id="departments">
          <div className="bmc-lp-inner bmc-lp-about__grid">
            <div className="bmc-lp-about__media">
              <img src={IMG.aboutCare} alt="Clinician caring for a patient" width={560} height={420} />
           
            </div>
            <div className="bmc-lp-about__copy">
              <h2 className="bmc-lp-h2">
                Short story about <span className="bmc-lp-accent-text">BMC</span> clinic.
              </h2>
              <p className="bmc-lp-body">
                We designed BMC around the moments that usually feel chaotic: scheduling, documentation, and
                follow-up. Teams see one timeline; patients see one inbox. Everyone stays aligned without extra noise.
              </p>
              <p className="bmc-lp-body">
                From first visit to long-term care, we keep the interface quiet so the medicine stays loud.
                <a href="#footer" className="bmc-lp-readmore">
                  Readmore
                </a>
              </p>
              <div className="bmc-lp-stats">
                <div className="bmc-lp-stat bmc-lp-stat--a">
                  <strong>1000+</strong>
                  <span>Happy patients</span>
                </div>
                <div className="bmc-lp-stat bmc-lp-stat--b">
                  <strong>30+</strong>
                  <span>Expert doctors</span>
                </div>
                <div className="bmc-lp-stat bmc-lp-stat--c">
                  <strong>10+</strong>
                  <span>Years of experience</span>
                </div>
                <div className="bmc-lp-stat bmc-lp-stat--d">
                  <strong>1200+</strong>
                  <span>Appointments booked</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bmc-lp-services" id="patients">
          <div className="bmc-lp-inner">
            <div className="bmc-lp-services__head">
              <div>
                <p className="bmc-lp-tag">
                  {lp.services_section?.tag || landingDefaults.services_section.tag}
                </p>
                <h2 className="bmc-lp-h2 bmc-lp-h2--plain">
                  {lp.services_section?.title || landingDefaults.services_section.title}
                </h2>
              </div>
              {servicesList.length > VISIBLE_SERVICE_SLOTS && (
                <div className="bmc-lp-carousel-nav" role="group" aria-label="Service slides">
                  <button type="button" className="bmc-lp-arrow" onClick={() => shiftServices(-1)} aria-label="Previous">
                    ‹
                  </button>
                  <button type="button" className="bmc-lp-arrow" onClick={() => shiftServices(1)} aria-label="Next">
                    ›
                  </button>
                </div>
              )}
            </div>
            <div className="bmc-lp-service-cards">
              {Array.from({ length: serviceVisibleSlots }, (_, offset) => offset).map((offset) => {
                const n = servicesList.length;
                const s = servicesList[(serviceIdx + offset) % n];
                const keyBase = s.specialtyKey || 'cms';
                return (
                  <article
                    key={`svc-${keyBase}-${serviceIdx}-${offset}-${s.title}`}
                    className={`bmc-lp-svc bmc-lp-svc--${s.tone}`}
                  >
                    <div className="bmc-lp-svc__water" aria-hidden />
                    <div className={`bmc-lp-svc__orb bmc-lp-svc__orb--${s.tone}`} aria-hidden />
                    <h3>{s.title}</h3>
                    <p>{s.body}</p>
                    {s.specialtyKey ? (
                      <button
                        type="button"
                        className="bmc-lp-svc__more"
                        onClick={() => goToSpecialty(s.specialtyKey)}
                        disabled={authLoading}
                      >
                        Read more
                      </button>
                    ) : (
                      <OutOrInLink href={s.read_more_url} className="bmc-lp-svc__more">
                        Read more
                      </OutOrInLink>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>
        </div>

        <section className="bmc-lp-split" id="contact">
          <div className="bmc-lp-split__panel bmc-lp-split__panel--teal">
            <div className="bmc-lp-split__pattern" aria-hidden />
            <h2 className="bmc-lp-split__title">Why choose BMC care?</h2>
            <ul className="bmc-lp-checkgrid">
              {[
                ['Advanced care', 'Protocols informed by outcomes, not paperwork.'],
                ['Online medicine', 'Secure video, messaging, and refill workflows.'],
                ['Medical & surgical', 'Coordinated handoffs across specialties.'],
                ['Lab tests', 'Tracked orders with patient-readable statuses.'],
              ].map(([t, d]) => (
                <li key={t}>
                  <span className="bmc-lp-check" aria-hidden />
                  <div>
                    <strong>{t}</strong>
                    <p>{d}</p>
                  </div>
                </li>
              ))}
            </ul>
            <button type="button" className="bmc-lp-btn-dark" onClick={goToAppointmentFlow} disabled={authLoading}>
              Make appointment
            </button>
          </div>
          <div className="bmc-lp-split__panel bmc-lp-split__panel--indigo">
            <div className="bmc-lp-split__waves" aria-hidden />
            <h2 className="bmc-lp-split__title">Emergency? Contact us.</h2>
            <p className="bmc-lp-split__lead">
              If you are experiencing an emergency, call local emergency services first. For urgent coordination, reach
              our duty desk.
            </p>
            <div className="bmc-lp-contact-rows">
              <div className="bmc-lp-contact-row">
                <span className="bmc-lp-contact-ico" aria-hidden />
                <div>
                  <span>Call us now</span>
                  <a href="https://wa.me/96171057952">
                    <strong>+961 71057952</strong>
                  </a>
                </div>
              </div>
              <div className="bmc-lp-contact-row">
                <span className="bmc-lp-contact-ico bmc-lp-contact-ico--mail" aria-hidden />
                <div>
                  <span>Mail us</span>
                  <a href="https://mail.google.com/mail/?view=cm&fs=1&to=hello@bmc.health" target="_blank" rel="noopener noreferrer">
                    <strong>hello@bmc.health</strong>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="bmc-lp-band bmc-lp-plain-slab">
          <PlainSlabDecor />
        <section className="bmc-lp-whowe" id="newsletter">
          <div className="bmc-lp-inner bmc-lp-whowe__grid">
            <div className="bmc-lp-whowe__art">
              <img
                className="bmc-lp-whowe__img"
                src={IMG.modernTech}
                alt="Clinical care with modern equipment at BMC"
                width={560}
                height={560}
                loading="lazy"
              />
            </div>
            <div>
              <p className="bmc-lp-tag bmc-lp-tag--soft">Who we are —</p>
              <h2 className="bmc-lp-h2 bmc-lp-h2--plain">We have advanced technologies</h2>
              <p className="bmc-lp-body">
                BMC connects devices, charts, and people with a single audit trail. Administrators get governance;
                clinicians get time; patients get transparency.
              </p>
              <p className="bmc-lp-body">
                We invest in interoperability so your data moves once — securely — instead of being retyped at every
                step.
              </p>
              <form className="bmc-lp-newsletter" onSubmit={onNewsletterSubmit}>
                <p className="bmc-lp-newsletter__label">Subscribe to our newsletter</p>
                <div className="bmc-lp-newsletter__row">
                  <input
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter your email"
                    aria-label="Email for newsletter"
                  />
                  <button type="submit" className="bmc-lp-newsletter__go" aria-label="Subscribe">
                    →
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        <section className="bmc-lp-team">
          <div className="bmc-lp-inner">
            <p className="bmc-lp-tag bmc-lp-tag--center">{lp.team_section?.tag || landingDefaults.team_section.tag}</p>
            <h2 className="bmc-lp-h2 bmc-lp-h2--center">
              {lp.team_section?.title || landingDefaults.team_section.title}
            </h2>
            <div className="bmc-lp-team__row">
  {landingDefaults.team.map((m, idx) => (
    <article
      key={m._id || `${m.name}-${m.role}-${idx}`}
      className={`bmc-lp-team-card bmc-lp-team-card--${m.card_bg || 'beige'}`}
    >
      <div className="bmc-lp-team-card__photo">
        <img src={m.image_url} alt="" width={280} height={320} />
      </div>
      <h3>{m.name}</h3>
      <p>{m.role}</p>
    </article>
  ))}
</div>
            <div className="bmc-lp-carousel-nav bmc-lp-carousel-nav--center" role="group" aria-label="Team carousel">
              <button type="button" className="bmc-lp-arrow" aria-label="Previous team">
                ‹
              </button>
              <button type="button" className="bmc-lp-arrow" aria-label="Next team">
                ›
              </button>
            </div>
          </div>
        </section>
        </div>

        <section className="bmc-lp-believe" id="mission">
          <div className="bmc-lp-believe__bg" aria-hidden />
          <div className="bmc-lp-inner bmc-lp-believe__grid">
            <div className="bmc-lp-believe__illus" aria-hidden>
              <div className="bmc-lp-believe__doc bmc-lp-believe__doc--m" />
              <div className="bmc-lp-believe__doc bmc-lp-believe__doc--f" />
            </div>
            <div className="bmc-lp-believe__copy">
              <h2>We believe in a healthier you</h2>
              <p>
                Care should feel steady: predictable scheduling, understandable results, and humans who remember your
                story. BMC keeps the operational layer invisible so attention stays on healing.
              </p>
              <p>
                Whether you are visiting once or for years, we build continuity into the product — not the paperwork.
              </p>
              <div className="bmc-lp-believe__actions">
                <button type="button" className="bmc-lp-btn-teal" onClick={goToAppointmentFlow} disabled={authLoading}>
                  Get a consultant
                </button>
               
              </div>
            </div>
          </div>
        </section>

        <div className="bmc-lp-band bmc-lp-plain-slab">
          <PlainSlabDecor />
        <section className="bmc-lp-testimonials">
          <div className="bmc-lp-inner">
            <p className="bmc-lp-tag bmc-lp-tag--center">
              {lp.clients_section?.tag || landingDefaults.clients_section.tag}
            </p>
            <h2 className="bmc-lp-h2 bmc-lp-h2--center">
              {lp.clients_section?.title || landingDefaults.clients_section.title}
            </h2>
            <div className="bmc-lp-testy-row">
  {landingDefaults.clients.map((c, i) => (
    <figure key={`${c.name}-${i}`} className="bmc-lp-testy">
      <blockquote>“{c.quote}”</blockquote>
      <figcaption>
        {c.name}
        {c.title ? ` (${c.title})` : ''}
      </figcaption>
    </figure>
  ))}
</div>
          </div>
        </section>

        <section className="bmc-lp-news" id="news">
          <div className="bmc-lp-inner">
            <div className="bmc-lp-news__icon" aria-hidden />
            <h2 className="bmc-lp-h2 bmc-lp-h2--center">
              {lp.news_section?.title || landingDefaults.news_section.title}
            </h2>
            <div className="bmc-lp-news__box">
              {(lp.news || []).map((n, i) => (
                <article
                  key={`${n.title}-${i}`}
                  className={`bmc-lp-news-row ${i % 2 ? 'bmc-lp-news-row--alt' : ''} ${i === 0 ? 'bmc-lp-news-row--no-side' : ''}`}
                >
                  <img src={n.image_url} alt="" width={120} height={90} />
                  <div className="bmc-lp-news-row__main">
                    <p className="bmc-lp-news-meta">
                      {n.date} <span aria-hidden> | </span> {n.category}
                    </p>
                    <h3>{n.title}</h3>
                  </div>
                  {i > 0 && (
                    <div className="bmc-lp-news-row__side">
                      <p className="bmc-lp-news-stats">
                        <span>{n.views} views</span>
                        <span>{n.likes} likes</span>
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
        </div>

        <section className="bmc-lp-faq" id="faq" aria-labelledby="faq-heading">
          <div className="bmc-lp-inner">
            <p className="bmc-lp-kicker">Help</p>
            <h2 id="faq-heading" className="bmc-lp-faq__title">
              Frequently asked questions
            </h2>
            <p className="bmc-lp-faq__lead">
              Quick answers about booking, accounts, and using BMC. For anything else, use the contact details in the
              footer or the contact block above.
            </p>
            <ol className="bmc-lp-faq__list">
              {FAQ_ITEMS.map((item, i) => {
                const open = !!faqOpen[item.q];
                const triggerId = `faq-trigger-${i}`;
                const panelId = `faq-panel-${i}`;
                return (
                  <li key={item.q} className={`bmc-lp-faq__item ${open ? 'is-open' : ''}`}>
                    <h3 className="bmc-lp-faq__heading">
                      <button
                        type="button"
                        className="bmc-lp-faq__trigger"
                        id={triggerId}
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={() => toggleFaq(item.q)}
                      >
                        <span className="bmc-lp-faq__num" aria-hidden>
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="bmc-lp-faq__trigger-label">{item.q}</span>
                        <span className="bmc-lp-faq__chevron" aria-hidden>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                            <path
                              d="M6 9l6 6 6-6"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                      </button>
                    </h3>
                    <div id={panelId} className="bmc-lp-faq__panel-anim" role="region" aria-labelledby={triggerId}>
                      <div className="bmc-lp-faq__panel">
                        <p className="bmc-lp-faq__a">{item.a}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="bmc-lp-faq__foot">
              <a href="https://mail.google.com/mail/?view=cm&fs=1&to=hello@bmc.health" target="_blank" rel="noopener noreferrer">
                    <strong>hello@bmc.health</strong>
                  </a>
            </p>
          </div>
        </section>
      </main>

      <footer className="bmc-lp-footer" id="footer">
        <div className="bmc-lp-inner bmc-lp-footer__grid">
          <div className="bmc-lp-footer__brand">
            <div className="bmc-lp-logo bmc-lp-logo--invert">
              <span className="bmc-lp-logo__mark" aria-hidden />
              <span className="bmc-lp-logo__text">BMC.</span>
            </div>
            <p>
              Clinic operations orchestrated for humans: secure access, clear workflows, and a single source of truth
              across your organization.
            </p>
            <p className="bmc-lp-footer__contact">
              <span className="bmc-lp-footer__contact-ico" aria-hidden />
              <a href="https://wa.me/96171057952" className="bmc-lp-footer__contact-link">
                +961 71 057 952
              </a>
            </p>
            <p className="bmc-lp-footer__contact">
              <span className="bmc-lp-footer__contact-ico bmc-lp-footer__contact-ico--mail" aria-hidden />
              <a href="https://mail.google.com/mail/?view=cm&fs=1&to=hello@bmc.health" target="_blank" rel="noopener noreferrer">
                    <strong>hello@bmc.health</strong>
                  </a>
            </p>
          </div>
          <div>
            <h4 className="bmc-lp-footer__h">Quick links</h4>
            <ul className="bmc-lp-footer__list">
              {FOOTER_QUICK_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <FooterQuickLink label={label} href={href} />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="bmc-lp-footer__h">Our services</h4>
            <ul className="bmc-lp-footer__list">
              {footerServiceRows.map((s) => (
                <li key={s.title}>
                  {s.specialtyKey ? (
                    <button
                      type="button"
                      className="bmc-lp-footer__link"
                      onClick={() => goToSpecialty(s.specialtyKey)}
                      disabled={authLoading}
                    >
                      {s.title}
                    </button>
                  ) : (
                    <a className="bmc-lp-footer__link" href="#patients">
                      {s.title}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div className="bmc-lp-footer__actions">
            <button type="button" className="bmc-lp-footer__pill" onClick={goToAppointmentFlow} disabled={authLoading}>
              Find a doctor
            </button>
            <Link to="/register/doctor" className="bmc-lp-footer__pill">
              Career
            </Link>
            <button type="button" className="bmc-lp-footer__pill" onClick={scrollToNewsletter}>
              Newsletter
            </button>
            <div className="bmc-lp-footer__social">
              {FOOTER_SOCIAL.map(({ label, href, icon }) => (
                <a
                  key={label}
                  href={href}
                  className="bmc-lp-footer__social-link"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                >
                  {icon}
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="bmc-lp-footer__bar">
          <div className="bmc-lp-inner bmc-lp-footer__bar-row">
            <p>© BMC {new Date().getFullYear()}. All rights reserved</p>
            <button type="button" className="bmc-lp-scroll-top" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              ↑
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
