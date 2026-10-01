"use client";

import { ChevronDown, LogOut, KeyRound, Search, UserCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export default function Topbar() {
  const [username, setUsername] = useState("User");
  const [role, setRole] = useState("User");
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setUsername(localStorage.getItem("username") || "User");
    setRole(localStorage.getItem("userRole") || "user");

    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const logout = () => {
    const keys = [
      "username",
      "email",
      "instituteCode",
      "userId",
      "userRole",
      "isAdmin",
      "allowedCourses",
    ];

    keys.forEach((key) => localStorage.removeItem(key));
    window.location.assign("/login");
  };

  return (
    <header className="px-8 py-4 flex items-center justify-between bg-[var(--color-paper-0)] border-b border-[var(--color-border)]">
      <div className="flex items-center gap-3 bg-[var(--color-surface-muted)] rounded-[9px] px-3 py-2 w-80">
        <Search size={18} className="text-[var(--color-text-muted)]" />
        <input
          type="text"
          placeholder="Search..."
          className="w-full bg-transparent text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] outline-none"
        />
      </div>

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="flex items-center gap-2 rounded-[10px] px-2 py-1.5 hover:bg-[var(--color-surface-muted)] transition"
          aria-expanded={open}
        >
          <UserCircle size={32} className="text-[var(--color-brand)]" />
          <div className="hidden md:block text-left">
            <p className="text-sm font-medium text-[var(--color-text)]">
              {username}
            </p>
            <p className="text-xs text-[var(--color-text-muted)] capitalize">
              {role === "admin" ? "Admin" : "User"}
            </p>
          </div>
          <ChevronDown
            size={16}
            className={`text-[var(--color-text-muted)] transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {open && (
          <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-52 rounded-[12px] border border-[var(--color-border)] bg-white p-2 shadow-[var(--shadow-raised)]">
            <Link
              href="/change-password"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
            >
              <KeyRound size={17} />
              Change password
            </Link>

            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm text-red-600 hover:bg-red-50"
            >
              <LogOut size={17} />
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
