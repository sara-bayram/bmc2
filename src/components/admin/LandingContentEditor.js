import React, { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../services/adminApi';
import { landingDefaults } from '../../data/landingDefaults';
import { useToast } from '../../context/ToastContext';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { Input, Select, TextArea } from '../common/Input';
import './LandingContentEditor.css';

function clone(d) {
  return JSON.parse(JSON.stringify(d));
}

function ensureHeroSlides(c) {
  const d = landingDefaults.hero.slides;
  const slides = [...(c.hero?.slides || [])];
  if (slides.length === 0 && c.hero?.image_url) {
    slides.push({ image_url: c.hero.image_url });
  }
  while (slides.length < 4) {
    slides.push({ image_url: d[slides.length].image_url });
  }
  return {
    ...c,
    hero: { slides: slides.slice(0, 4) },
  };
}

export function LandingContentEditor() {
  const { showSuccess, showError } = useToast();
  const [content, setContent] = useState(() => clone(landingDefaults));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setMsg('');
    try {
      const { data } = await adminApi.siteContent();
      if (data?.content) setContent(ensureHeroSlides(data.content));
    } catch (e) {
      const m = e.response?.data?.message || 'Could not load site content.';
      setMsg(m);
      showError(m);
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    load();
  }, [load]);

  async function save() {
    setSaving(true);
    setMsg('');
    try {
      const { data } = await adminApi.putSiteContent(content);
      if (data?.content) setContent(ensureHeroSlides(data.content));
      const ok = 'Saved. The public home page will show this content.';
      setMsg(ok);
      showSuccess(ok);
    } catch (e) {
      const m = e.response?.data?.message || 'Save failed.';
      setMsg(m);
      showError(m);
    } finally {
      setSaving(false);
    }
  }

  const bb = content.booking_bar || landingDefaults.booking_bar;
  const heroSlides = ensureHeroSlides(content).hero.slides;

  async function onHeroFile(e, slideIndex) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('hero', file);
      const { data } = await adminApi.uploadHeroImage(fd, slideIndex);
      if (data?.content) setContent(ensureHeroSlides(data.content));
      const ok = `Hero slide ${slideIndex + 1} uploaded and saved.`;
      setMsg(ok);
      showSuccess(ok);
    } catch (err) {
      const m = err.response?.data?.message || err.message || 'Hero upload failed.';
      setMsg(m);
      showError(m);
    } finally {
      e.target.value = '';
    }
  }

  return (
    <Card
      title="Home page content"
      subtitle="Four hero carousel images (upload or URL each), booking bar, services carousel, team, testimonials, and news."
    >
      {loading ? (
        <p className="bmc-muted">Loading…</p>
      ) : (
        <div className="bmc-lp-editor">
          <section className="bmc-lp-editor__section">
            <h3>Hero carousel (4 slides)</h3>
            <p className="bmc-muted">
              The home page hero shows four images with automatic sliding and dot controls. Upload JPEG, PNG, WebP, or
              GIF (max 5&nbsp;MB) per slide to <code>backend/uploads/site/</code>, or paste an image URL and use
              &quot;Save to live site&quot;.
            </p>
            {[0, 1, 2, 3].map((slideIndex) => (
              <div key={slideIndex} className="bmc-lp-editor__hero-slide">
                <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.95rem' }}>Slide {slideIndex + 1}</h4>
                <div className="bmc-lp-editor__grid2" style={{ alignItems: 'end' }}>
                  <Input
                    label="Image URL"
                    value={heroSlides[slideIndex]?.image_url ?? ''}
                    onChange={(e) =>
                      setContent((c) => {
                        const base = ensureHeroSlides(c);
                        const slides = [...base.hero.slides];
                        slides[slideIndex] = { ...slides[slideIndex], image_url: e.target.value };
                        return { ...base, hero: { slides } };
                      })
                    }
                    placeholder={landingDefaults.hero.slides[slideIndex]?.image_url}
                  />
                  <label className="bmc-field">
                    <span className="bmc-field__label">Upload for this slide</span>
                    <input
                      className="bmc-field__input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={(ev) => onHeroFile(ev, slideIndex)}
                    />
                  </label>
                </div>
                {heroSlides[slideIndex]?.image_url && (
                  <img
                    src={heroSlides[slideIndex].image_url}
                    alt=""
                    style={{
                      marginTop: '0.5rem',
                      maxWidth: 'min(100%, 200px)',
                      height: 'auto',
                      borderRadius: 8,
                      display: 'block',
                    }}
                  />
                )}
              </div>
            ))}
          </section>
          <section className="bmc-lp-editor__section">
            <h3>Booking bar</h3>
            <div className="bmc-lp-editor__grid2">
              <Input
                label="Name field placeholder"
                value={bb.name_placeholder}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    booking_bar: { ...c.booking_bar, name_placeholder: e.target.value },
                  }))
                }
              />
              <Input
                label="Location select placeholder"
                value={bb.location_placeholder}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    booking_bar: { ...c.booking_bar, location_placeholder: e.target.value },
                  }))
                }
              />
              <Input
                label="Service select placeholder"
                value={bb.service_placeholder}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    booking_bar: { ...c.booking_bar, service_placeholder: e.target.value },
                  }))
                }
              />
            </div>
            <p className="bmc-muted" style={{ marginTop: '0.75rem', marginBottom: '0.35rem' }}>
              Location options
            </p>
            <div className="bmc-lp-editor__rows">
              {(bb.location_options || []).map((row, i) => (
                <div key={`loc-${i}`} className="bmc-lp-editor__row">
                  <Input
                    label={i === 0 ? 'Value' : ''}
                    value={row.value}
                    onChange={(e) => {
                      const next = [...(bb.location_options || [])];
                      next[i] = { ...next[i], value: e.target.value };
                      setContent((c) => ({ ...c, booking_bar: { ...c.booking_bar, location_options: next } }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Label' : ''}
                    value={row.label}
                    onChange={(e) => {
                      const next = [...(bb.location_options || [])];
                      next[i] = { ...next[i], label: e.target.value };
                      setContent((c) => ({ ...c, booking_bar: { ...c.booking_bar, location_options: next } }));
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      const next = (bb.location_options || []).filter((_, j) => j !== i);
                      setContent((c) => ({ ...c, booking_bar: { ...c.booking_bar, location_options: next } }));
                    }}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <div className="bmc-lp-editor__toolbar">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setContent((c) => ({
                      ...c,
                      booking_bar: {
                        ...c.booking_bar,
                        location_options: [...(c.booking_bar?.location_options || []), { value: '', label: '' }],
                      },
                    }))
                  }
                >
                  Add location
                </Button>
              </div>
            </div>
            <p className="bmc-muted" style={{ marginTop: '0.75rem', marginBottom: '0.35rem' }}>
              Service options
            </p>
            <div className="bmc-lp-editor__rows">
              {(bb.service_options || []).map((row, i) => (
                <div key={`svc-${i}`} className="bmc-lp-editor__row">
                  <Input
                    label={i === 0 ? 'Value' : ''}
                    value={row.value}
                    onChange={(e) => {
                      const next = [...(bb.service_options || [])];
                      next[i] = { ...next[i], value: e.target.value };
                      setContent((c) => ({ ...c, booking_bar: { ...c.booking_bar, service_options: next } }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Label' : ''}
                    value={row.label}
                    onChange={(e) => {
                      const next = [...(bb.service_options || [])];
                      next[i] = { ...next[i], label: e.target.value };
                      setContent((c) => ({ ...c, booking_bar: { ...c.booking_bar, service_options: next } }));
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      const next = (bb.service_options || []).filter((_, j) => j !== i);
                      setContent((c) => ({ ...c, booking_bar: { ...c.booking_bar, service_options: next } }));
                    }}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <div className="bmc-lp-editor__toolbar">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setContent((c) => ({
                      ...c,
                      booking_bar: {
                        ...c.booking_bar,
                        service_options: [...(c.booking_bar?.service_options || []), { value: '', label: '' }],
                      },
                    }))
                  }
                >
                  Add service
                </Button>
              </div>
            </div>
          </section>

          <section className="bmc-lp-editor__section">
            <h3>Services carousel</h3>
            <p className="bmc-muted">
              Three cards are visible at once. When you add more than three services, arrow controls appear on the home
              page to rotate the window.
            </p>
            <div className="bmc-lp-editor__grid2">
              <Input
                label="Tag line"
                value={content.services_section?.tag || ''}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    services_section: { ...c.services_section, tag: e.target.value },
                  }))
                }
              />
              <Input
                label="Title"
                value={content.services_section?.title || ''}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    services_section: { ...c.services_section, title: e.target.value },
                  }))
                }
              />
            </div>
            <p className="bmc-muted" style={{ marginTop: '0.75rem', marginBottom: '0.35rem' }}>
              Service cards
            </p>
            <div className="bmc-lp-editor__rows">
              {(content.services || landingDefaults.services || []).map((svc, i) => (
                <div key={`svc-card-${i}`} className="bmc-lp-editor__row bmc-lp-editor__row--news">
                  <Input
                    label={i === 0 ? 'Title' : ''}
                    value={svc.title}
                    onChange={(e) => {
                      const next = [...(content.services || [])];
                      next[i] = { ...next[i], title: e.target.value };
                      setContent((c) => ({ ...c, services: next }));
                    }}
                  />
                  <TextArea
                    label={i === 0 ? 'Description' : ''}
                    value={svc.body}
                    rows={2}
                    onChange={(e) => {
                      const next = [...(content.services || [])];
                      next[i] = { ...next[i], body: e.target.value };
                      setContent((c) => ({ ...c, services: next }));
                    }}
                  />
                  <Select
                    label={i === 0 ? 'Card style' : ''}
                    value={svc.tone || 'blue'}
                    onChange={(e) => {
                      const next = [...(content.services || [])];
                      next[i] = { ...next[i], tone: e.target.value };
                      setContent((c) => ({ ...c, services: next }));
                    }}
                  >
                    <option value="blue">Lavender / blue</option>
                    <option value="cream">Cream / orange</option>
                    <option value="mint">Mint / teal</option>
                  </Select>
                  <Input
                    label={i === 0 ? 'Read more link' : ''}
                    value={svc.read_more_url || ''}
                    onChange={(e) => {
                      const next = [...(content.services || [])];
                      next[i] = { ...next[i], read_more_url: e.target.value };
                      setContent((c) => ({ ...c, services: next }));
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() =>
                      setContent((c) => ({ ...c, services: (c.services || []).filter((_, j) => j !== i) }))
                    }
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <div className="bmc-lp-editor__toolbar">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setContent((c) => ({
                      ...c,
                      services: [
                        ...(c.services || []),
                        { title: '', body: '', tone: 'blue', read_more_url: '/login' },
                      ],
                    }))
                  }
                >
                  Add service
                </Button>
              </div>
            </div>
          </section>

          <section className="bmc-lp-editor__section">
            <h3>Team section</h3>
            <div className="bmc-lp-editor__grid2">
              <Input
                label="Tag line"
                value={content.team_section?.tag || ''}
                onChange={(e) =>
                  setContent((c) => ({ ...c, team_section: { ...c.team_section, tag: e.target.value } }))
                }
              />
              <Input
                label="Title"
                value={content.team_section?.title || ''}
                onChange={(e) =>
                  setContent((c) => ({ ...c, team_section: { ...c.team_section, title: e.target.value } }))
                }
              />
            </div>
            <p className="bmc-muted" style={{ marginTop: '0.75rem', marginBottom: '0.35rem' }}>
              Team members
            </p>
            <div className="bmc-lp-editor__rows">
              {(content.team || []).map((m, i) => (
                <div key={`tm-${i}`} className="bmc-lp-editor__row bmc-lp-editor__row--team">
                  <Input
                    label={i === 0 ? 'Name' : ''}
                    value={m.name}
                    onChange={(e) => {
                      const next = [...(content.team || [])];
                      next[i] = { ...next[i], name: e.target.value };
                      setContent((c) => ({ ...c, team: next }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Role' : ''}
                    value={m.role}
                    onChange={(e) => {
                      const next = [...(content.team || [])];
                      next[i] = { ...next[i], role: e.target.value };
                      setContent((c) => ({ ...c, team: next }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Image URL' : ''}
                    value={m.image_url}
                    onChange={(e) => {
                      const next = [...(content.team || [])];
                      next[i] = { ...next[i], image_url: e.target.value };
                      setContent((c) => ({ ...c, team: next }));
                    }}
                  />
                  <Select
                    label={i === 0 ? 'Card style' : ''}
                    value={m.card_bg || 'beige'}
                    onChange={(e) => {
                      const next = [...(content.team || [])];
                      next[i] = { ...next[i], card_bg: e.target.value };
                      setContent((c) => ({ ...c, team: next }));
                    }}
                  >
                    <option value="beige">Beige</option>
                    <option value="blue">Blue</option>
                    <option value="teal">Teal</option>
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setContent((c) => ({ ...c, team: (c.team || []).filter((_, j) => j !== i) }))}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <div className="bmc-lp-editor__toolbar">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setContent((c) => ({
                      ...c,
                      team: [
                        ...(c.team || []),
                        { name: '', role: '', image_url: '', card_bg: 'beige' },
                      ],
                    }))
                  }
                >
                  Add team member
                </Button>
              </div>
            </div>
          </section>

          <section className="bmc-lp-editor__section">
            <h3>Clients (testimonials)</h3>
            <div className="bmc-lp-editor__grid2">
              <Input
                label="Tag"
                value={content.clients_section?.tag || ''}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    clients_section: { ...c.clients_section, tag: e.target.value },
                  }))
                }
              />
              <Input
                label="Title"
                value={content.clients_section?.title || ''}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    clients_section: { ...c.clients_section, title: e.target.value },
                  }))
                }
              />
            </div>
            <div className="bmc-lp-editor__rows" style={{ marginTop: '0.75rem' }}>
              {(content.clients || []).map((cl, i) => (
                <div key={`cl-${i}`} className="bmc-lp-editor__row bmc-lp-editor__row--client">
                  <TextArea
                    label={i === 0 ? 'Quote' : ''}
                    value={cl.quote}
                    rows={2}
                    onChange={(e) => {
                      const next = [...(content.clients || [])];
                      next[i] = { ...next[i], quote: e.target.value };
                      setContent((c) => ({ ...c, clients: next }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Name' : ''}
                    value={cl.name}
                    onChange={(e) => {
                      const next = [...(content.clients || [])];
                      next[i] = { ...next[i], name: e.target.value };
                      setContent((c) => ({ ...c, clients: next }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Title / role' : ''}
                    value={cl.title}
                    onChange={(e) => {
                      const next = [...(content.clients || [])];
                      next[i] = { ...next[i], title: e.target.value };
                      setContent((c) => ({ ...c, clients: next }));
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() =>
                      setContent((c) => ({ ...c, clients: (c.clients || []).filter((_, j) => j !== i) }))
                    }
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <div className="bmc-lp-editor__toolbar">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setContent((c) => ({
                      ...c,
                      clients: [...(c.clients || []), { quote: '', name: '', title: '' }],
                    }))
                  }
                >
                  Add testimonial
                </Button>
              </div>
            </div>
          </section>

          <section className="bmc-lp-editor__section">
            <h3>News &amp; events</h3>
            <div className="bmc-lp-editor__grid2">
              <Input
                label="Section title"
                value={content.news_section?.title || ''}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    news_section: { ...c.news_section, title: e.target.value },
                  }))
                }
              />
              <Input
                label="“View all blogs” link (path)"
                value={content.news_section?.view_all_url || ''}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    news_section: { ...c.news_section, view_all_url: e.target.value },
                  }))
                }
              />
            </div>
            <div className="bmc-lp-editor__rows" style={{ marginTop: '0.75rem' }}>
              {(content.news || []).map((n, i) => (
                <div key={`nw-${i}`} className="bmc-lp-editor__row bmc-lp-editor__row--news">
                  <Input
                    label={i === 0 ? 'Date' : ''}
                    value={n.date}
                    onChange={(e) => {
                      const next = [...(content.news || [])];
                      next[i] = { ...next[i], date: e.target.value };
                      setContent((c) => ({ ...c, news: next }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Category' : ''}
                    value={n.category}
                    onChange={(e) => {
                      const next = [...(content.news || [])];
                      next[i] = { ...next[i], category: e.target.value };
                      setContent((c) => ({ ...c, news: next }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Title' : ''}
                    value={n.title}
                    onChange={(e) => {
                      const next = [...(content.news || [])];
                      next[i] = { ...next[i], title: e.target.value };
                      setContent((c) => ({ ...c, news: next }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Views' : ''}
                    type="number"
                    min={0}
                    value={n.views}
                    onChange={(e) => {
                      const next = [...(content.news || [])];
                      next[i] = { ...next[i], views: Number(e.target.value) || 0 };
                      setContent((c) => ({ ...c, news: next }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Likes' : ''}
                    type="number"
                    min={0}
                    value={n.likes}
                    onChange={(e) => {
                      const next = [...(content.news || [])];
                      next[i] = { ...next[i], likes: Number(e.target.value) || 0 };
                      setContent((c) => ({ ...c, news: next }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Image URL' : ''}
                    value={n.image_url}
                    onChange={(e) => {
                      const next = [...(content.news || [])];
                      next[i] = { ...next[i], image_url: e.target.value };
                      setContent((c) => ({ ...c, news: next }));
                    }}
                  />
                  <Input
                    label={i === 0 ? 'Read more URL' : ''}
                    value={n.read_more_url}
                    onChange={(e) => {
                      const next = [...(content.news || [])];
                      next[i] = { ...next[i], read_more_url: e.target.value };
                      setContent((c) => ({ ...c, news: next }));
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setContent((c) => ({ ...c, news: (c.news || []).filter((_, j) => j !== i) }))}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <div className="bmc-lp-editor__toolbar">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setContent((c) => ({
                      ...c,
                      news: [
                        ...(c.news || []),
                        {
                          date: '',
                          category: '',
                          title: '',
                          views: 0,
                          likes: 0,
                          image_url: '',
                          read_more_url: '/login',
                        },
                      ],
                    }))
                  }
                >
                  Add news row
                </Button>
              </div>
            </div>
          </section>

          <div className="bmc-lp-editor__toolbar">
            <Button type="button" loading={saving} loadingLabel="Saving…" onClick={save}>
              Save to live site
            </Button>
            <Button type="button" variant="ghost" onClick={load} disabled={saving || loading}>
              Reload from server
            </Button>
          </div>
          {msg && (
            <p
              className={`bmc-lp-editor__msg ${msg.includes('Saved') ? 'bmc-lp-editor__msg--ok' : 'bmc-lp-editor__msg--err'}`}
            >
              {msg}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
