import React from 'react';
import './MainBackdrop.css';

/** Topo + mesh + soft orbs — same visual language as auth / marketing, theme-aware. */
export function MainBackdrop() {
  return (
    <div className="bmc-main-backdrop" aria-hidden>
      <div className="bmc-main-backdrop__topo" />
      <div className="bmc-main-backdrop__mesh" />
      <span className="bmc-main-backdrop__orb bmc-main-backdrop__orb--1" />
      <span className="bmc-main-backdrop__orb bmc-main-backdrop__orb--2" />
      <span className="bmc-main-backdrop__orb bmc-main-backdrop__orb--3" />
    </div>
  );
}
