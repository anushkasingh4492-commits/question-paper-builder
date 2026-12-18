"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast";
import { ArrowRight, Check, ChevronDown, Trash2 } from "lucide-react";

export default function SubscriptionPage() {
  const router = useRouter();
  const [catalog, setCatalog] = useState<Record<string, Record<string, string[]>>>({});
  const { show: showToast, remove: removeToast } = useToast();

  useEffect(() => {
    fetch("/api/questions?metadata=true")
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((data) => {
        const next: Record<string, Record<string, string[]>> = {};

        for (const item of data.catalog || []) {
          const rawBoard = String(item.board || "").trim();
          const boardName = /maharashtra|msbshse/i.test(rawBoard)
            ? "Maharashtra Board"
            : rawBoard.toUpperCase() === "CBSE"
              ? "CBSE"
              : rawBoard;

          const className = String(item.class ?? "").replace(/^class\\s*/i, "").trim();
          const subjectName = String(item.subject || "").trim();

          if (!boardName || !className || !subjectName) continue;
          next[boardName] ??= {};
          next[boardName][className] ??= [];
          if (!next[boardName][className].includes(subjectName)) {
            next[boardName][className].push(subjectName);
          }
        }

        setCatalog(next);
      })
      .catch(() => setCatalog({}));
  }, []);

  const boards = Array.from(
    new Set(["CBSE", "ICSE", "Maharashtra Board", "Competitive Exams", ...Object.keys(catalog)])
  ).sort((a, b) => a.localeCompare(b));

  const [board, setBoard] = useState("");
  const [className, setClassName] = useState("");
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const classes = board ? Object.keys(catalog[board] || {}).sort((a, b) => Number(a) - Number(b)) : [];
  const subjects = board && className ? catalog[board]?.[className] || [] : [];

  const toggleSubject = (subject: string) => {
    const key = subscriptionKey(board, className, subject);

    setSelectedCourses((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key]
    );
  };

  const removeSelection = (key: string) => {
    setSelectedCourses((current) => current.filter((item) => item !== key));
  };

  const clearCurrentLevel = () => {
    if (!board || !className) return;
    const prefix = `${board}::${className}::`;
    setSelectedCourses((current) =>
      current.filter((item) => !item.startsWith(prefix))
    );
  };

  const subscriptionKey = (b: string, c: string, sub: string) =>
    `${b}::${c}::${sub}`;

  const saveSubscription = async () => {
    if (selectedCourses.length === 0) {
      const toastId = showToast("Select at least one class and subject before continuing.");
      setTimeout(() => {
        removeToast(toastId);
      }, 5000);
      return;
    }

    if (isSaving) return;

    setIsSaving(true);

    try {
      const response = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedCourses }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not save your subscriptions.");
      }

      localStorage.setItem("allowedCourses", JSON.stringify(selectedCourses));
      router.push("/dashboard");
    } catch (error) {
      const toastId = showToast(error instanceof Error ? error.message : "Could not save your subscriptions.");
      setTimeout(() => {
        removeToast(toastId);
      }, 5000);
      setIsSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--color-paper-50)] px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 text-center">
          <div className="mb-6 flex justify-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-[18px] bg-white border border-[var(--color-border)] shadow-sm overflow-hidden">
              <img
                src="/assets/logo.png"
                alt="Paper Tree"
                className="h-full w-full object-contain p-2"
              />
            </div>
          </div>

          <h1
            className="text-4xl font-semibold text-[var(--color-brand)] sm:text-5xl"
            style={{ fontFamily: "Source Serif 4, serif" }}
          >
            Choose your subscription
          </h1>
          <p className="mt-3 text-sm text-[var(--color-text-muted)]">
            Choose a board, class and the exact subjects you want access to.
            You can add more than one combination.
          </p>
        </div>

        <section className="rounded-[16px] border border-[var(--color-border)] bg-white p-6 shadow-[var(--shadow-card)]">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Board
              </label>
              <div className="relative">
                <select
                  value={board}
                  onChange={(e) => {
                    setBoard(e.target.value);
                    setClassName("");
                  }}
                  className="w-full appearance-none rounded-[9px] border border-[var(--color-border)] bg-white px-4 py-3 pr-10 text-sm outline-none focus:border-[var(--color-brand)]"
                >
                  <option value="">Select board</option>
                  {boards.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" size={17} />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Class
              </label>
              <div className="relative">
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  disabled={!board}
                  className="w-full appearance-none rounded-[9px] border border-[var(--color-border)] bg-white px-4 py-3 pr-10 text-sm outline-none disabled:opacity-50 focus:border-[var(--color-brand)]"
                >
                  <option value="">Select class</option>
                  {classes.map((item) => (
                    <option key={item} value={item}>
                      Class {item}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" size={17} />
              </div>
            </div>
          </div>

          <div className="mt-7 border-t border-[var(--color-border)] pt-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2
                  className="text-2xl font-semibold"
                  style={{ fontFamily: "Source Serif 4, serif" }}
                >
                  Subjects
                </h2>
                <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                  {board && className
                    ? `Subjects available for ${board} — Class ${className}`
                    : "Select a board and class first."}
                </p>
              </div>

              {board && className && selectedCourses.some((item) => item.startsWith(`${board}::${className}::`)) && (
                <button
                  type="button"
                  onClick={clearCurrentLevel}
                  className="text-sm font-medium text-[var(--color-brand)] hover:underline"
                >
                  Clear this class
                </button>
              )}
            </div>

            {!board || !className ? (
              <div className="mt-5 rounded-[12px] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-muted)] px-5 py-10 text-center text-sm text-[var(--color-text-muted)]">
                Choose a board and class to see the subjects from the question bank.
              </div>
            ) : subjects.length === 0 ? (
              <div className="mt-5 rounded-[12px] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-muted)] px-5 py-10 text-center text-sm text-[var(--color-text-muted)]">
                No question-bank subjects are currently available for this combination.
              </div>
            ) : (
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {subjects.map((subject) => {
                  const key = subscriptionKey(board, className, subject);
                  const selected = selectedCourses.includes(key);

                  return (
                    <button
                      type="button"
                      key={subject}
                      onClick={() => toggleSubject(subject)}
                      className={`flex items-center justify-between rounded-[10px] border p-4 text-left transition ${
                        selected
                          ? "border-[var(--color-brand)] bg-[var(--color-paper-50)]"
                          : "border-[var(--color-border)] bg-white hover:border-[var(--color-brand)]"
                      }`}
                    >
                      <span className="font-medium text-[var(--color-text)]">
                        {subject}
                      </span>
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                          selected
                            ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white"
                            : "border-[var(--color-border-strong)]"
                        }`}
                      >
                        {selected && <Check size={14} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="mt-6 rounded-[16px] border border-[var(--color-border)] bg-white p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2
                className="text-2xl font-semibold"
                style={{ fontFamily: "Source Serif 4, serif" }}
              >
                Selected access
              </h2>
              <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                Each row is a separate board + class + subject combination.
              </p>
            </div>
            <span className="rounded-full bg-[var(--color-paper-100)] px-3 py-1 text-sm font-semibold text-[var(--color-brand)]">
              {selectedCourses.length} selected
            </span>
          </div>

          {selectedCourses.length === 0 ? (
            <p className="mt-5 rounded-[10px] bg-[var(--color-surface-muted)] p-4 text-sm text-[var(--color-text-muted)]">
              Nothing selected yet.
            </p>
          ) : (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {selectedCourses.map((key) => {
                const [selectedBoard, selectedClass, selectedSubject] = key.split("::");
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--color-border)] p-4"
                  >
                    <div>
                      <p className="font-semibold">{selectedSubject}</p>
                      <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                        {selectedBoard} · Class {selectedClass}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSelection(key)}
                      className="rounded-full p-2 text-[var(--color-text-muted)] hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove ${selectedSubject}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="mt-7 flex justify-end">
          <button
            type="button"
            onClick={saveSubscription}
            className="flex items-center gap-2 rounded-[9px] bg-[var(--color-brand)] px-8 py-3.5 text-sm font-semibold text-white hover:bg-[var(--color-brand-dark)]"
          >
            Continue to dashboard
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </main>
  );
}
