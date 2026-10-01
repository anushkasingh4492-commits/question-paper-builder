"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    setUserId(localStorage.getItem("userId") || "");
    setIsAdmin(localStorage.getItem("isAdmin") === "true");
  }, []);

  const submit = async () => {
    setError("");
    setMessage("");

    if (isAdmin && !userId) {
      setError(
        "The master-admin account still uses the configured master credentials. Change this password from the master-admin configuration before enabling self-service changes."
      );
      return;
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/account/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to change password.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Password changed successfully.");
    } catch (error: any) {
      setError(error.message || "Unable to change password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-xl">
        <div className="rounded-[14px] border border-[var(--color-border)] bg-white p-7 shadow-[var(--shadow-card)]">
          <h1
            className="text-3xl font-semibold text-[var(--color-text)]"
            style={{ fontFamily: "Source Serif 4, serif" }}
          >
            Change password
          </h1>
          <p className="mt-2 text-sm text-[var(--color-text-muted)]">
            Update the password for your account.
          </p>

          <div className="mt-7 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Current password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-[8px] border border-[var(--color-border)] p-3 outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                New password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-[8px] border border-[var(--color-border)] p-3 outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Confirm new password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-[8px] border border-[var(--color-border)] p-3 outline-none"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {message && (
              <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                {message}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => router.back()}
                className="rounded-[8px] border border-[var(--color-border)] px-5 py-3 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={saving}
                className="rounded-[8px] bg-[var(--color-brand)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving ? "Saving..." : "Change password"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
