"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck, Layers3, GraduationCap, Settings2,
} from "lucide-react";

const menuItems = [
  { title: "Home", icon: "/assets/ui-design/65d91.svg", href: "/dashboard" },
  { title: "Create Paper", icon: "/assets/ui-design/fc593.svg", href: "/create-paper" },
  { title: "Drafts", icon: "/assets/ui-design/1cbda.svg", href: "/drafts" },
  { title: "Papers", icon: "/assets/ui-design/d8465.svg", href: "/papers" },
  { title: "Question Bank", icon: "/assets/ui-design/8701b.svg", href: "/question-bank" },
  { title: "Templates", icon: "/assets/ui-design/98252.svg", href: "/templates" },
  { title: "Chapters", icon: Layers3, href: "/chapters" },
  { title: "Subscription", icon: GraduationCap, href: "/subscription" },
];

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const isAdminActive = pathname === "/admin" || pathname.startsWith("/admin/");

  return (
    <aside className={`pt-sidebar ${open ? "pt-sidebar-open" : ""}`}>
      <Link href="/dashboard" className="pt-brand" onClick={onClose}>
        <img src="/assets/logo.png" alt="Paper Tree" />
        <span className="pt-brand-copy">
          <strong>Paper Tree</strong>
          <small>Test Generator</small>
        </span>
      </Link>

      <div className="pt-nav-label">WORKSPACE</div>
      <nav className="pt-nav" aria-label="Main navigation">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
          return (
            <Link key={item.href} href={item.href} onClick={onClose} className={`pt-nav-item ${active ? "active" : ""}`}>
              {typeof Icon === "string" ? <img src={Icon} alt="" aria-hidden="true" /> : <Icon size={18} strokeWidth={1.8} />}
              <span>{item.title}</span>
            </Link>
          );
        })}
      </nav>

      <div className="pt-sidebar-bottom">
        <div className="pt-nav-label">MANAGEMENT</div>
        <Link href="/admin" onClick={onClose} className={`pt-nav-item ${isAdminActive ? "active" : ""}`}>
          <ShieldCheck size={18} strokeWidth={1.8} />
          <span>Admin Panel</span>
        </Link>
        <div className="pt-sidebar-note">
          <Settings2 size={15} />
          <span>Assessment Creation Tool</span>
        </div>
      </div>
    </aside>
  );
}
