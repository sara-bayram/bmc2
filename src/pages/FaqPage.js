import React from 'react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '../components/layout/ThemeToggle';
import './LandingPage.css';
import './FaqPage.css';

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

export function FaqPage() {
  return (
    <div className="bmc-lp bmc-faq">
      <header className="bmc-lp-header">
        <div className="bmc-lp-inner bmc-lp-header__row">
          <Link to="/" className="bmc-lp-logo">
            <span className="bmc-lp-logo__mark" aria-hidden />
            <span className="bmc-lp-logo__text">BMC.</span>
          </Link>
          <nav className="bmc-lp-nav" aria-label="Primary">
            <Link to="/">Home</Link>
            <Link to="/login">Log in</Link>
            <Link to="/register/patient">Register</Link>
          </nav>
          <div className="bmc-lp-header__tools">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="bmc-faq__main">
        <div className="bmc-lp-inner">
          <p className="bmc-lp-kicker">Help</p>
          <h1 className="bmc-faq__title">Frequently asked questions</h1>
          <p className="bmc-faq__lead">
            Quick answers about booking, accounts, and using BMC. For anything else, reach us through the contact details
            on the home page.
          </p>
          <ol className="bmc-faq__list">
            {FAQ_ITEMS.map((item, i) => (
              <li key={item.q} className="bmc-faq__item">
                <h2 className="bmc-faq__q">
                  <span className="bmc-faq__num" aria-hidden>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {item.q}
                </h2>
                <p className="bmc-faq__a">{item.a}</p>
              </li>
            ))}
          </ol>
          <p className="bmc-faq__foot">
            <Link to="/" className="bmc-faq__back">
              ← Back to home
            </Link>
            <span className="bmc-faq__dot" aria-hidden>
              ·
            </span>
            <a href="mailto:hello@bmc.health" className="bmc-faq__back">
              hello@bmc.health
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
