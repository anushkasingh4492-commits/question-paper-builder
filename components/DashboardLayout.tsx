"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./topbar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="pt-app-shell">
      <Sidebar open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="pt-sidebar-backdrop"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <div className="pt-app-main">
        <Topbar onMenuClick={() => setMobileNavOpen(true)} />
        <main className="pt-main-content">{children}</main>
      </div>
    </div>
  );
}
