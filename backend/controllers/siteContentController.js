const SiteContent = require('../models/SiteContent');
const Doctor = require('../models/Doctor');
const { listApprovedDoctorSpecialties } = require('../utils/approvedSpecialties');
const { logActivity } = require('../utils/activity');
const { publicUrlForSiteHeroFile, unlinkPriorSiteHeroIfLocal } = require('../utils/siteHeroUpload');
const { eligibilityForHomepage } = require('../utils/doctorFeatured');

const HERO_SLIDE_COUNT = 4;

const SERVICE_CARD_TONES = ['blue', 'cream', 'mint'];

const DEFAULT_HERO_SLIDES = [
  {
    image_url:
      'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=800&q=80',
  },
  {
    image_url:
      'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80',
  },
  {
    image_url:
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80',
  },
  {
    image_url:
      'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=800&q=80',
  },
];

const DEFAULT_LANDING = {
  hero: {
    slides: DEFAULT_HERO_SLIDES.map((s) => ({ ...s })),
  },
  booking_bar: {
    name_placeholder: "Enter a doctor's name",
    location_placeholder: 'Select your location',
    service_placeholder: 'Select a service',
    location_options: [
      { value: 'north', label: 'North wing' },
      { value: 'south', label: 'South clinic' },
      { value: 'virtual', label: 'Virtual' },
    ],
    service_options: [
      { value: 'primary', label: 'Primary care' },
      { value: 'cardiology', label: 'Cardiology' },
      { value: 'dermatology', label: 'Dermatology' },
    ],
  },
  services_section: {
    tag: 'Our services',
    title: 'High quality services for you',
  },
  services: [
    {
      title: 'Allergic care',
      body:
        'Comprehensive evaluation and treatment plans tailored to your immune health and daily comfort.',
      tone: 'blue',
      read_more_url: '/login',
    },
    {
      title: 'Dental care',
      body: 'Preventive visits, restorative work, and gentle coordination with your broader care team.',
      tone: 'cream',
      read_more_url: '/login',
    },
    {
      title: 'Eye care',
      body: 'Vision screening, chronic condition support, and referrals when specialized care is needed.',
      tone: 'mint',
      read_more_url: '/login',
    },
  ],
  team_section: {
    tag: '— Our team —',
    title: 'Our dedicated doctors',
  },
  team: [
    {
      name: 'Dr. Jessy Hanna',
      role: 'Radiology specialist',
      image_url:
        'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80',
      card_bg: 'beige',
    },
    {
      name: 'Dr. Mary Joe',
      role: 'Cardiology specialist',
      image_url:
        'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=400&q=80',
      card_bg: 'blue',
    },
    {
      name: 'Dr. Karim Hassan',
      role: 'Cardiology specialist',
      image_url:
        'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80',
      card_bg: 'beige',
    },
    {
      name: 'Thomas Jack',
      role: 'Neurology specialist',
      image_url:
        'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=400&q=80',
      card_bg: 'teal',
    },
  ],
  clients_section: {
    tag: 'Testimonials',
    title: 'What our clients say',
  },
  clients: [
  {
    name: "Sarah Ahmed",
    title: "Patient",
    quote:
      "Booking appointments became so simple and fast.",
  },
  {
    name: "Dr. Karim Hassan",
    title: "Cardiologist",
    quote:
      "BMC helps me manage appointments and patient reports without stress or confusion.",
  },
  {
    name: "Lina Khoury",
    title: "Patient",
    quote:
      "The system feels modern, smooth, and very easy to use for both doctors and patients.",
  },
],
  news_section: {
    title: 'Latest news & events',
    view_all_url: '/login',
  },
  news: [
    {
      date: 'January 15, 2021',
      category: 'Research',
      title: 'Finding meaning in the intersection between marriage and medicine…',
      views: 233,
      likes: 33,
      image_url:
        'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=200&q=80',
      read_more_url: '/login',
    },
    {
      date: 'January 12, 2021',
      category: 'Care',
      title: 'Telemedicine and antibiotics: what patients should ask every visit…',
      views: 198,
      likes: 28,
      image_url:
        'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=200&q=80',
      read_more_url: '/login',
    },
    {
      date: 'January 8, 2021',
      category: 'Lab',
      title: 'From symptom timeline to diagnosis: how structured intake helps…',
      views: 176,
      likes: 21,
      image_url:
        'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=200&q=80',
      read_more_url: '/login',
    },
    {
      date: 'January 3, 2021',
      category: 'Community',
      title: 'Building trust in busy clinics with transparent scheduling…',
      views: 142,
      likes: 19,
      image_url:
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=200&q=80',
      read_more_url: '/login',
    },
  ],
};

function sanitizeHero(h) {
  if (!h || typeof h !== 'object') {
    return { slides: DEFAULT_HERO_SLIDES.map((s) => ({ image_url: s.image_url })) };
  }
  const fallback = (i) => DEFAULT_HERO_SLIDES[Math.min(i, HERO_SLIDE_COUNT - 1)].image_url;
  let slides = [];
  if (Array.isArray(h.slides)) {
    slides = h.slides
      .slice(0, HERO_SLIDE_COUNT)
      .map((s, i) => ({
        image_url: String(s?.image_url ?? '').trim().slice(0, 2000) || fallback(i),
      }));
  }
  if (slides.length === 0 && h.image_url) {
    slides = [
      {
        image_url: String(h.image_url).trim().slice(0, 2000) || fallback(0),
      },
    ];
  }
  while (slides.length < HERO_SLIDE_COUNT) {
    slides.push({ image_url: fallback(slides.length) });
  }
  return { slides };
}

function deepMergeDefaults(stored) {
  if (!stored || typeof stored !== 'object') return JSON.parse(JSON.stringify(DEFAULT_LANDING));
  const out = JSON.parse(JSON.stringify(DEFAULT_LANDING));
  if (stored.booking_bar && typeof stored.booking_bar === 'object') {
    out.booking_bar = { ...out.booking_bar, ...stored.booking_bar };
    if (Array.isArray(stored.booking_bar.location_options)) {
      out.booking_bar.location_options = stored.booking_bar.location_options;
    }
    if (Array.isArray(stored.booking_bar.service_options)) {
      out.booking_bar.service_options = stored.booking_bar.service_options;
    }
  }
  if (stored.services_section && typeof stored.services_section === 'object') {
    out.services_section = { ...out.services_section, ...stored.services_section };
  }
  if (Array.isArray(stored.services)) out.services = stored.services;
  if (stored.team_section && typeof stored.team_section === 'object') {
    out.team_section = { ...out.team_section, ...stored.team_section };
  }
  if (Array.isArray(stored.team)) out.team = stored.team;
  if (stored.clients_section && typeof stored.clients_section === 'object') {
    out.clients_section = { ...out.clients_section, ...stored.clients_section };
  }
  if (Array.isArray(stored.clients)) out.clients = stored.clients;
  if (stored.news_section && typeof stored.news_section === 'object') {
    out.news_section = { ...out.news_section, ...stored.news_section };
  }
  if (Array.isArray(stored.news)) out.news = stored.news;
  if (stored.hero && typeof stored.hero === 'object') {
    out.hero = sanitizeHero(stored.hero);
  }
  return out;
}

async function loadMerged() {
  const row = await SiteContent.findOne({ key: 'landing' }).lean();
  const stored = row?.content;
  return deepMergeDefaults(stored);
}

const FEATURED_TEAM_BG = ['beige', 'blue', 'teal'];

async function loadFeaturedTeamForLanding() {
  const raw = await Doctor.find({
    is_featured: true,
    approval_status: 'approved',
    is_active: { $ne: false },
  })
    .select('first_name last_name specialization profile_image')
    .sort({ updatedAt: -1 })
    .limit(24)
    .lean();

  const out = [];
  for (let i = 0; i < raw.length; i++) {
    const d = raw[i];
    if (eligibilityForHomepage(d)) continue;
    out.push({
      _id: String(d._id),
      name: `Dr. ${d.first_name.trim()} ${d.last_name.trim()}`,
      role: d.specialization.trim(),
      image_url: d.profile_image.trim(),
      card_bg: FEATURED_TEAM_BG[out.length % FEATURED_TEAM_BG.length],
    });
  }
  return out;
}

async function getPublicSiteContent(_req, res) {
  const [content, featured_team, live_specialties] = await Promise.all([
    loadMerged(),
    loadFeaturedTeamForLanding(),
    listApprovedDoctorSpecialties(),
  ]);
  res.json({ content, featured_team, live_specialties });
}

async function getAdminSiteContent(_req, res) {
  const content = await loadMerged();
  res.json({ content });
}

const MAX_ARR = 40;

function sanitizeOption(o) {
  if (!o || typeof o !== 'object') return null;
  const value = String(o.value ?? '').trim().slice(0, 120);
  const label = String(o.label ?? '').trim().slice(0, 200);
  if (!label) return null;
  return { value: value || label, label };
}

function sanitizeBody(body, existingMerged = null) {
  if (!body || typeof body !== 'object') return null;
  const priorHero = existingMerged?.hero && typeof existingMerged.hero === 'object' ? existingMerged.hero : null;
  const hero =
    body.hero !== undefined && body.hero !== null
      ? sanitizeHero(body.hero)
      : priorHero
        ? sanitizeHero(priorHero)
        : DEFAULT_LANDING.hero;
  const booking_bar = body.booking_bar && typeof body.booking_bar === 'object' ? body.booking_bar : {};
  const locOpts = Array.isArray(booking_bar.location_options)
    ? booking_bar.location_options.map(sanitizeOption).filter(Boolean).slice(0, MAX_ARR)
    : DEFAULT_LANDING.booking_bar.location_options;
  const svcOpts = Array.isArray(booking_bar.service_options)
    ? booking_bar.service_options.map(sanitizeOption).filter(Boolean).slice(0, MAX_ARR)
    : DEFAULT_LANDING.booking_bar.service_options;

  const services = Array.isArray(body.services)
    ? body.services
        .filter((s) => s && typeof s === 'object')
        .slice(0, MAX_ARR)
        .map((s, i) => ({
          title: String(s.title ?? '').trim().slice(0, 200),
          body: String(s.body ?? '').trim().slice(0, 2000),
          tone: SERVICE_CARD_TONES.includes(s.tone) ? s.tone : SERVICE_CARD_TONES[i % SERVICE_CARD_TONES.length],
          read_more_url: String(s.read_more_url ?? '').trim().slice(0, 500) || '/login',
        }))
        .filter((s) => s.title && s.body)
    : null;

  const services_section =
    body.services_section && typeof body.services_section === 'object'
      ? {
          tag:
            String(body.services_section.tag ?? '').trim().slice(0, 200) ||
            DEFAULT_LANDING.services_section.tag,
          title:
            String(body.services_section.title ?? '').trim().slice(0, 200) ||
            DEFAULT_LANDING.services_section.title,
        }
      : DEFAULT_LANDING.services_section;

  const team = Array.isArray(body.team)
    ? body.team
        .filter((m) => m && typeof m === 'object')
        .slice(0, MAX_ARR)
        .map((m) => ({
          name: String(m.name ?? '').trim().slice(0, 120),
          role: String(m.role ?? '').trim().slice(0, 200),
          image_url: String(m.image_url ?? '').trim().slice(0, 2000),
          card_bg: ['beige', 'blue', 'teal'].includes(m.card_bg) ? m.card_bg : 'beige',
        }))
        .filter((m) => m.name)
    : null;

  const clients = Array.isArray(body.clients)
    ? body.clients
        .filter((c) => c && typeof c === 'object')
        .slice(0, MAX_ARR)
        .map((c) => ({
          quote: String(c.quote ?? '').trim().slice(0, 2000),
          name: String(c.name ?? '').trim().slice(0, 120),
          title: String(c.title ?? '').trim().slice(0, 120),
          avatar_url: c.avatar_url ? String(c.avatar_url).trim().slice(0, 2000) : '',
        }))
        .filter((c) => c.quote && c.name)
    : null;

  const news = Array.isArray(body.news)
    ? body.news
        .filter((n) => n && typeof n === 'object')
        .slice(0, MAX_ARR)
        .map((n) => ({
          date: String(n.date ?? '').trim().slice(0, 80),
          category: String(n.category ?? '').trim().slice(0, 80),
          title: String(n.title ?? '').trim().slice(0, 300),
          views: Math.max(0, Math.min(1e9, Number(n.views) || 0)),
          likes: Math.max(0, Math.min(1e9, Number(n.likes) || 0)),
          image_url: String(n.image_url ?? '').trim().slice(0, 2000),
          read_more_url: String(n.read_more_url ?? '').trim().slice(0, 500) || '/login',
        }))
        .filter((n) => n.title)
    : null;

  const team_section =
    body.team_section && typeof body.team_section === 'object'
      ? {
          tag: String(body.team_section.tag ?? '').trim().slice(0, 200) || DEFAULT_LANDING.team_section.tag,
          title:
            String(body.team_section.title ?? '').trim().slice(0, 200) || DEFAULT_LANDING.team_section.title,
        }
      : DEFAULT_LANDING.team_section;

  const clients_section =
    body.clients_section && typeof body.clients_section === 'object'
      ? {
          tag: String(body.clients_section.tag ?? '').trim().slice(0, 200) || DEFAULT_LANDING.clients_section.tag,
          title:
            String(body.clients_section.title ?? '').trim().slice(0, 200) ||
            DEFAULT_LANDING.clients_section.title,
        }
      : DEFAULT_LANDING.clients_section;

  const news_section =
    body.news_section && typeof body.news_section === 'object'
      ? {
          title:
            String(body.news_section.title ?? '').trim().slice(0, 200) || DEFAULT_LANDING.news_section.title,
          view_all_url:
            String(body.news_section.view_all_url ?? '').trim().slice(0, 500) ||
            DEFAULT_LANDING.news_section.view_all_url,
        }
      : DEFAULT_LANDING.news_section;

  return {
    hero,
    booking_bar: {
      name_placeholder:
        String(booking_bar.name_placeholder ?? '').trim().slice(0, 200) ||
        DEFAULT_LANDING.booking_bar.name_placeholder,
      location_placeholder:
        String(booking_bar.location_placeholder ?? '').trim().slice(0, 200) ||
        DEFAULT_LANDING.booking_bar.location_placeholder,
      service_placeholder:
        String(booking_bar.service_placeholder ?? '').trim().slice(0, 200) ||
        DEFAULT_LANDING.booking_bar.service_placeholder,
      location_options: locOpts.length ? locOpts : DEFAULT_LANDING.booking_bar.location_options,
      service_options: svcOpts.length ? svcOpts : DEFAULT_LANDING.booking_bar.service_options,
    },
    services_section,
    services: services !== null ? services : DEFAULT_LANDING.services,
    team_section,
    team: team !== null ? team : DEFAULT_LANDING.team,
    clients_section,
    clients: clients !== null ? clients : DEFAULT_LANDING.clients,
    news_section,
    news: news !== null ? news : DEFAULT_LANDING.news,
  };
}

async function putAdminSiteContent(req, res) {
  const existing = await loadMerged();
  const content = sanitizeBody(req.body?.content ?? req.body, existing);
  if (!content) return res.status(400).json({ message: 'Invalid body: expected { content: { ... } }' });
  const oldSlides = existing.hero?.slides || [];
  const newSlides = content.hero?.slides || [];
  for (let i = 0; i < HERO_SLIDE_COUNT; i++) {
    const a = oldSlides[i]?.image_url;
    const b = newSlides[i]?.image_url;
    if (a && a !== b) unlinkPriorSiteHeroIfLocal(a);
  }
  await SiteContent.findOneAndUpdate(
    { key: 'landing' },
    { key: 'landing', content },
    { upsert: true, new: true }
  );
  await logActivity('site_content_updated', { actorRole: 'admin', actorId: req.auth.sub });
  res.json({ content });
}

async function postHeroImage(req, res) {
  if (!req.file?.filename) {
    return res.status(400).json({ message: 'Image file required (form field name: hero)' });
  }
  const slideIndex = parseInt(String(req.params.slideIndex), 10);
  if (Number.isNaN(slideIndex) || slideIndex < 0 || slideIndex >= HERO_SLIDE_COUNT) {
    return res.status(400).json({ message: 'slideIndex must be 0, 1, 2, or 3' });
  }
  const publicUrl = publicUrlForSiteHeroFile(req.file.filename);
  if (!publicUrl) {
    return res.status(400).json({ message: 'Invalid upload filename' });
  }
  const merged = await loadMerged();
  const slides = sanitizeHero(merged.hero).slides.map((s) => ({ ...s }));
  const previous = slides[slideIndex]?.image_url;
  unlinkPriorSiteHeroIfLocal(previous);
  slides[slideIndex] = { image_url: publicUrl };
  const draft = { ...merged, hero: { slides } };
  const content = sanitizeBody(draft, merged);
  await SiteContent.findOneAndUpdate(
    { key: 'landing' },
    { key: 'landing', content },
    { upsert: true, new: true }
  );
  await logActivity('site_hero_image_uploaded', {
    actorRole: 'admin',
    actorId: req.auth.sub,
    meta: { slideIndex },
  });
  res.json({ content });
}

module.exports = {
  DEFAULT_LANDING,
  getPublicSiteContent,
  getAdminSiteContent,
  putAdminSiteContent,
  postHeroImage,
};
