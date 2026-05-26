import React from 'react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle';
import '../../pages/LandingPage.css';
import '../../pages/AuthPages.css';

const DEFAULT_IMAGE = `${process.env.PUBLIC_URL || ''}/assets/login.jpg`;

/**
 * Split auth layout: full-bleed brand photo left (like MEDIGRAPH-style references),
 * form on the right over the landing topo + mesh background.
 */
export function MarketingAuthShell({
  imageSrc = DEFAULT_IMAGE,
  brandTagline = 'Care that connects — appointments, records, and follow-ups in one calm place.',
  kicker,
  title,
  lead,
  children,
}) {
  return (
    <div className="bmc-lp bmc-auth-lp bmc-auth-lp--split">
      <header className="bmc-auth-lp__topbar">
        <Link to="/" className="bmc-lp-logo" aria-label="BMC home">
          <span className="bmc-lp-logo__mark" aria-hidden />
          <span className="bmc-lp-logo__text">BMC.</span>
        </Link>
        <div className="bmc-auth-lp__topbar-tools">
          <ThemeToggle />
          <Link to="/" className="bmc-auth-lp__topbar-link">
            ← Back to site
          </Link>
        </div>
      </header>

      <div className="bmc-auth-lp__split">
        <aside className="bmc-auth-lp__brand-panel" aria-label="BMC">
          <img className="bmc-auth-lp__brand-img" src={imageSrc} alt="" width={960} height={1200} />
          <div className="bmc-auth-lp__brand-scrim" />
          <div className="bmc-auth-lp__brand-content">
            <div className="bmc-auth-lp__brand-mark" aria-hidden />
            <span className="bmc-auth-lp__brand-name">BMC</span>
            <p className="bmc-auth-lp__brand-tagline">{brandTagline}</p>
          </div>
        </aside>

        <div className="bmc-auth-lp__form-panel">
          <div className="bmc-auth-lp__ring-field" aria-hidden />
          <div className="bmc-auth-lp__mesh" aria-hidden />
          <span className="bmc-auth-lp__orb bmc-auth-lp__orb--1" aria-hidden />
          <span className="bmc-auth-lp__orb bmc-auth-lp__orb--2" aria-hidden />
          <span className="bmc-auth-lp__orb bmc-auth-lp__orb--3" aria-hidden />

          <div className="bmc-auth-lp__form-inner">
            <header className="bmc-auth-lp__form-header">
              <div className="bmc-auth-lp__card-icon" aria-hidden />
              {kicker ? <p className="bmc-lp-kicker bmc-auth-lp__kicker">{kicker}</p> : null}
              <h1 className="bmc-auth-lp__headline">{title}</h1>
              {lead ? <p className="bmc-auth-lp__sub">{lead}</p> : null}
            </header>
            <div className="bmc-auth-lp__body">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
