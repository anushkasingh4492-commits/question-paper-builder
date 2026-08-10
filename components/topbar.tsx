"use client";

import { Bell, Search, UserCircle, LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export default function Topbar() {
  const router = useRouter();

  const [username, setUsername] = useState("User");
  const [instituteCode, setInstituteCode] = useState("");
  const [allowedCourses, setAllowedCourses] = useState<string[]>([]);

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const notificationRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // --------------------------------------------------
  // Load actual user data
  // --------------------------------------------------

  useEffect(() => {
    const savedUsername =
      localStorage.getItem("username") || "User";

    const savedInstituteCode =
      localStorage.getItem("instituteCode") || "";

    const savedCourses = JSON.parse(
      localStorage.getItem("allowedCourses") || "[]"
    );

    setUsername(savedUsername);
    setInstituteCode(savedInstituteCode);
    setAllowedCourses(
      Array.isArray(savedCourses) ? savedCourses : []
    );
  }, []);

  // --------------------------------------------------
  // Close dropdowns when clicking outside
  // --------------------------------------------------

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        notificationRef.current &&
        !notificationRef.current.contains(target)
      ) {
        setShowNotifications(false);
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(target)
      ) {
        setShowProfile(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  // --------------------------------------------------
  // Notifications
  // --------------------------------------------------

  const notifications: {
    title: string;
    description: string;
  }[] = [];

  if (allowedCourses.length === 0) {
    notifications.push({
      title: "No subscriptions",
      description:
        "You haven't selected any courses yet.",
    });
  }

  const draftData =
    typeof window !== "undefined"
      ? localStorage.getItem("paperData")
      : null;

  if (draftData) {
    notifications.push({
      title: "Draft available",
      description:
        "You have a paper draft that you can continue.",
    });
  }

  if (allowedCourses.length > 0) {
    notifications.push({
      title: "Subscription active",
      description: `${allowedCourses.length} course${
        allowedCourses.length === 1 ? "" : "s"
      } available to you.`,
    });
  }

  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    const saved = localStorage.getItem("notifications");

    if (saved) {
      try {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setNotificationCount(
            parsed.filter((notification: any) => !notification.read).length
          );
        }
      } catch {
        setNotificationCount(0);
      }
    }
  }, []);

  // --------------------------------------------------
  // Logout
  // --------------------------------------------------

  const handleLogout = () => {
    localStorage.removeItem("username");
    localStorage.removeItem("instituteCode");
    localStorage.removeItem("allowedCourses");
    localStorage.removeItem("paperData");

    router.push("/login");
  };

  return (
    <header className="h-[72px] border-b border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between px-8">
      
      {/* ------------------------------------------------
          Search
      ------------------------------------------------ */}

      <div className="flex items-center gap-3 bg-[var(--color-surface-muted)] rounded-[8px] px-3 py-2 w-80">
        <Search
          size={18}
          className="text-[var(--color-text-muted)]"
        />

        <input
          type="text"
          placeholder="Search..."
          className="w-full bg-transparent text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] outline-none"
        />
      </div>

      {/* ------------------------------------------------
          Right Section
      ------------------------------------------------ */}

      <div className="flex items-center gap-5">

        {/* ================================
            Notifications
        ================================= */}

        <div
          ref={notificationRef}
          className="relative"
        >
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfile(false);
              setNotificationCount(0);
            }}
            className="relative flex items-center justify-center w-10 h-10 rounded-full hover:bg-[var(--color-surface-muted)] transition"
            aria-label="Notifications"
          >
            <Bell
              size={22}
              className="text-[var(--color-brand)]"
            />

            {notificationCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-[var(--color-board-tag)] text-white text-[10px] font-semibold rounded-full px-1">
                {notificationCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-12 w-[340px] bg-white border border-[var(--color-border)] rounded-xl shadow-[var(--shadow-raised)] z-50 overflow-hidden">

              <div className="px-5 py-4 border-b border-[var(--color-border)]">
                <h3
                  className="font-semibold text-[var(--color-text)]"
                  style={{
                    fontFamily:
                      "Source Serif 4, Georgia, serif",
                  }}
                >
                  Notifications
                </h3>

                <p className="text-xs text-[var(--color-text-muted)] mt-1">
                  Updates from your account
                </p>
              </div>

              <div className="max-h-[300px] overflow-y-auto">

                {notifications.length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <p className="text-sm text-[var(--color-text-muted)]">
                      You're all caught up.
                    </p>
                  </div>
                ) : (
                  notifications.map((notification, index) => (
                    <div
                      key={index}
                      className="px-5 py-4 border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-muted)] transition"
                    >
                      <p className="text-sm font-semibold text-[var(--color-text)]">
                        {notification.title}
                      </p>

                      <p className="text-xs text-[var(--color-text-muted)] mt-1 leading-5">
                        {notification.description}
                      </p>
                    </div>
                  ))
                )}

              </div>
            </div>
          )}
        </div>

        {/* ================================
            Profile
        ================================= */}

        <div
          ref={profileRef}
          className="relative"
        >
          <button
            onClick={() => {
              setShowProfile(!showProfile);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 cursor-pointer rounded-lg px-2 py-1.5 hover:bg-[var(--color-surface-muted)] transition"
          >
            <UserCircle
              size={32}
              className="text-[var(--color-text)]"
            />

            <div className="hidden md:block text-left">
              <p className="text-sm font-medium text-[var(--color-text)]">
                {username}
              </p>

              <p className="text-xs text-[var(--color-text-muted)]">
                Admin
              </p>
            </div>
          </button>

          {showProfile && (
            <div className="absolute right-0 top-12 w-[280px] bg-white border border-[var(--color-border)] rounded-xl shadow-[var(--shadow-raised)] z-50 overflow-hidden">

              {/* User information */}

              <div className="px-5 py-5 border-b border-[var(--color-border)]">

                <div className="flex items-center gap-3">

                  <UserCircle
                    size={42}
                    className="text-[var(--color-brand)]"
                  />

                  <div>
                    <p className="font-semibold text-[var(--color-text)]">
                      {username}
                    </p>

                    <p className="text-xs text-[var(--color-text-muted)]">
                      Admin
                    </p>
                  </div>

                </div>

                {instituteCode && (
                  <div className="mt-4">
                    <p className="text-[11px] uppercase tracking-wide text-[var(--color-text-muted)]">
                      Institute Code
                    </p>

                    <p className="text-sm font-medium text-[var(--color-text)] mt-1">
                      {instituteCode}
                    </p>
                  </div>
                )}

                <div className="mt-3">
                  <p className="text-[11px] uppercase tracking-wide text-[var(--color-text-muted)]">
                    Subscribed Courses
                  </p>

                  <p className="text-sm font-medium text-[var(--color-text)] mt-1">
                    {allowedCourses.length}
                  </p>
                </div>

              </div>

              {/* Logout */}

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-5 py-4 text-sm text-[var(--color-board-tag)] hover:bg-[var(--color-surface-muted)] transition"
              >
                <LogOut size={18} />
                Sign out
              </button>

            </div>
          )}
        </div>

      </div>
    </header>
  );
}