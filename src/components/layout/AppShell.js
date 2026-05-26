import React from 'react';
import { SidebarNav } from './SidebarNav';
import { TopBar } from './TopBar';
import { MainBackdrop } from './MainBackdrop';
import './AppShell.css';

export function AppShell({ navItems, brand, title, subtitle, children }) {
  return (
    <div className="bmc-shell">
      <SidebarNav items={navItems} brand={brand} />
      <main className="bmc-shell__main">
        <MainBackdrop />
        <div className="bmc-shell__inner">
          <TopBar title={title} subtitle={subtitle} />
          {children}
        </div>
      </main>
    </div>
  );
}
