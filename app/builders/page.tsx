"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  Plus,
  RotateCcw,
  Save,
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import PaperCanvas from "@/components/builder/PaperCanvas";
import QuestionCard from "@/components/builder/QuestionCard";
import {
  readPaperState,
  toPaperData,
  writePaperState,
  type PaperState,
} from "@/lib/paperState";
import type { Question } from "@/types/question";

type BankFilters = {
  marks: string;
  type: string;
  difficulty: string;
  search: string;
  page: number;
};

const initialFilters: BankFilters = {
  marks: "All",
  type: "All",
  difficulty: "All",
  search: "",
  page: 1,
};

function errorMessage(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback;
}

export default function BuilderPage() {
  const router = useRouter();
  const [state, setState] = useState<PaperState | null>(null);
  const [orTarget, setOrTarget] = useState<Question | null>(null);
  const [bank, setBank] = useState<Question[]>([]);
  const [bankMeta, setBankMeta] = useState({ total: 0, totalPages: 1 });
  const [bankFilters, setBankFilters] = useState<BankFilters>(initialFilters);
  const [bankLoading, setBankLoading] = useState(false);
  const [bankError, setBankError] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const hydrated = useRef(false);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  useEffect(() => {
    setState(readPaperState());
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!state || !hydrated.current) return;
    writePaperState(state);
  }, [state]);

  const saveDraftNow = useCallback(async (current: PaperState) => {
    setSaving(true);
    setSaveStatus("");
    setSaveError("");

    try {
      const id = current.draftId || crypto.randomUUID();
      const title =
        current.title || current.testName || current.examName || "Untitled paper";

      const response = await fetch("/api/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          title,
          draftData: toPaperData({ ...current, draftId: id }),
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(data.message || "The draft could not be saved.");
      }

      if (!current.draftId) {
        setState((previous) =>
          previous && !previous.draftId
            ? { ...previous, draftId: id }
            : previous
        );
      }

      setSaveStatus("All changes saved.");
      return true;
    } catch (reason) {
      setSaveError(errorMessage(reason, "The draft could not be saved."));
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  useEffect(() => {
    if (!state || !hydrated.current) return;

    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      void saveDraftNow(state);
    }, 1200);

    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [state, saveDraftNow]);

  const chaptersKey = state?.chapters.join("|") || "";
  const board = state?.board || "";
  const studentClass = state?.class || "";
  const subject = state?.subject || "";

  useEffect(() => {
    if (!board || !studentClass || !subject) {
      setBank([]);
      setBankMeta({ total: 0, totalPages: 1 });
      return;
    }

    let cancelled = false;
    setBankLoading(true);
    setBankError("");

    const params = new URLSearchParams({
      board,
      class: studentClass,
      subject,
      chapters: chaptersKey,
      page: String(bankFilters.page),
      pageSize: "20",
    });

    if (bankFilters.marks !== "All") {
      params.set("marks", bankFilters.marks);
    }

    fetch(`/api/questions?${params}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load suggested questions.");
        }
        if (!cancelled) {
          setBank(Array.isArray(data.questions) ? data.questions : []);
          setBankMeta({
            total: Number(data.total || 0),
            totalPages: Math.max(1, Number(data.totalPages || 1)),
          });
        }
      })
      .catch((reason) => {
        if (!cancelled) {
          setBank([]);
          setBankError(errorMessage(reason, "Unable to load suggested questions."));
        }
      })
      .finally(() => {
        if (!cancelled) setBankLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    board,
    studentClass,
    subject,
    chaptersKey,
    bankFilters.page,
    bankFilters.marks,
  ]);

  const selectedIds = useMemo(
    () => new Set((state?.questions || []).map((question) => question.id)),
    [state?.questions]
  );

  const visibleBankQuestions = useMemo(() => {
    const search = bankFilters.search.trim().toLowerCase();

    return bank.filter((question) => {
      if (selectedIds.has(question.id)) return false;
      if (
        bankFilters.type !== "All" &&
        String(question.type || "Question") !== bankFilters.type
      ) {
        return false;
      }
      if (
        bankFilters.difficulty !== "All" &&
        String(question.difficulty || "") !== bankFilters.difficulty
      ) {
        return false;
      }
      if (!search) return true;

      return `${question.stem} ${question.chapter?.title || ""}`
        .toLowerCase()
        .includes(search);
    });
  }, [bank, bankFilters.search, bankFilters.type, bankFilters.difficulty, selectedIds]);

  const update = useCallback((patch: Partial<PaperState>) => {
    setState((previous) => (previous ? { ...previous, ...patch } : previous));
  }, []);

  const addQuestion = useCallback(
    (question: Question) => {
      if (!state) return;

      if (orTarget) {
        const targetId = orTarget.id;
        setState((previous) => {
          if (!previous) return previous;

          return {
            ...previous,
            questions: previous.questions.map((item) => {
              if (item.id !== targetId) return item;
              if (item.orQuestions?.some((option) => option.id === question.id)) {
                return item;
              }
              return {
                ...item,
                orQuestions: [...(item.orQuestions || []), question],
              };
            }),
          };
        });
        setOrTarget(null);
        return;
      }

      setState((previous) => {
        if (!previous || previous.questions.some((item) => item.id === question.id)) {
          return previous;
        }

        return { ...previous, questions: [...previous.questions, question] };
      });
    },
    [orTarget, state]
  );

  const removeQuestion = useCallback((id: string) => {
    setState((previous) =>
      previous
        ? { ...previous, questions: previous.questions.filter((q) => q.id !== id) }
        : previous
    );
    setOrTarget((previous) => (previous?.id === id ? null : previous));
  }, []);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!state || !over) return;

    const dragged = active.data.current?.question as Question | undefined;

    if (over.id === "paper-drop-zone" || !selectedIds.has(String(active.id))) {
      if (dragged) addQuestion(dragged);
      return;
    }

    if (active.id === over.id) return;

    const oldIndex = state.questions.findIndex((q) => q.id === active.id);
    const newIndex = state.questions.findIndex((q) => q.id === over.id);

    if (oldIndex < 0 || newIndex < 0) return;

    setState((previous) =>
      previous
        ? { ...previous, questions: arrayMove(previous.questions, oldIndex, newIndex) }
        : previous
    );
  }

  async function openPreview() {
    if (!state) return;

    const saved = await saveDraftNow(state);
    if (!saved) return;

    writePaperState(state);
    router.push("/builders/preview");
  }

  function goBack() {
    if (state) writePaperState(state);
    router.push("/create-paper");
  }

  function changeBankFilter(patch: Partial<BankFilters>) {
    setBankFilters((previous) => ({ ...previous, ...patch, page: 1 }));
  }

  if (!state) {
    return (
      <DashboardLayout>
        <p className="p-8 text-sm text-[var(--color-text-muted)]">
          Loading paper builder…
        </p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <div className="mx-auto w-full max-w-[1500px] px-4 py-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-brand)]">
                Paper builder
              </p>
              <h1 className="text-3xl font-semibold text-[var(--color-text)]">
                {state.title || "Untitled paper"}
              </h1>
              <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                {[state.board, state.class, state.subject].filter(Boolean).join(" · ") ||
                  "Set your paper details to see suggested questions."}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={goBack}
                className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--color-border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
              >
                <ArrowLeft size={16} />
                Back
              </button>
              <button
                type="button"
                onClick={() => void saveDraftNow(state)}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--color-border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] disabled:opacity-60"
              >
                <Save size={16} />
                {saving ? "Saving…" : "Save draft"}
              </button>
              <button
                type="button"
                onClick={() => void openPreview()}
                className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--color-brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-brand-dark)]"
              >
                <Eye size={16} />
                Generate preview
              </button>
            </div>
          </div>

          {(saveError || saveStatus) && (
            <div
              role={saveError ? "alert" : "status"}
              className={`mb-5 flex items-center gap-2 rounded-lg border p-3 text-sm ${
                saveError
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {saveError && <AlertCircle size={16} />}
              {saveError || saveStatus}
            </div>
          )}

          <div className="grid items-start gap-6 xl:grid-cols-[300px_minmax(0,1fr)_330px]">
            <aside className="space-y-4 rounded-[12px] border border-[var(--color-border)] bg-white p-5 shadow-[var(--shadow-card)]">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--color-brand)]">
                Paper details
              </h2>

              <label className="block text-xs font-semibold text-[var(--color-text-muted)]">
                Institute name
                <input
                  className="mt-1 w-full rounded-[8px] border border-[var(--color-border)] px-3 py-2 text-sm"
                  value={state.schoolName || ""}
                  onChange={(event) => update({ schoolName: event.target.value })}
                />
              </label>

              <label className="block text-xs font-semibold text-[var(--color-text-muted)]">
                Test name
                <input
                  className="mt-1 w-full rounded-[8px] border border-[var(--color-border)] px-3 py-2 text-sm"
                  value={state.title}
                  onChange={(event) =>
                    update({
                      title: event.target.value,
                      testName: event.target.value,
                      examName: event.target.value,
                    })
                  }
                />
              </label>

              <label className="block text-xs font-semibold text-[var(--color-text-muted)]">
                Class
                <input
                  className="mt-1 w-full rounded-[8px] border border-[var(--color-border)] px-3 py-2 text-sm"
                  value={state.className || state.class}
                  onChange={(event) =>
                    update({ class: event.target.value, className: event.target.value })
                  }
                />
              </label>

              <label className="block text-xs font-semibold text-[var(--color-text-muted)]">
                Subject
                <input
                  className="mt-1 w-full rounded-[8px] border border-[var(--color-border)] px-3 py-2 text-sm"
                  value={state.subjectName || state.subject}
                  onChange={(event) =>
                    update({ subject: event.target.value, subjectName: event.target.value })
                  }
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-[var(--color-text-muted)]">
                  Date
                  <input
                    className="mt-1 w-full rounded-[8px] border border-[var(--color-border)] px-3 py-2 text-xs"
                    value={state.examDate || ""}
                    onChange={(event) => update({ examDate: event.target.value })}
                  />
                </label>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)]">
                  Duration
                  <input
                    className="mt-1 w-full rounded-[8px] border border-[var(--color-border)] px-3 py-2 text-xs"
                    value={state.duration || ""}
                    onChange={(event) => update({ duration: event.target.value })}
                  />
                </label>
              </div>

              <label className="block text-xs font-semibold text-[var(--color-text-muted)]">
                Target marks
                <input
                  type="number"
                  min={0}
                  className="mt-1 w-full rounded-[8px] border border-[var(--color-border)] px-3 py-2 text-sm"
                  value={state.totalMarks}
                  onChange={(event) => update({ totalMarks: Number(event.target.value) })}
                />
              </label>

              <label className="block text-xs font-semibold text-[var(--color-text-muted)]">
                Instructions
                <textarea
                  rows={5}
                  className="mt-1 w-full rounded-[8px] border border-[var(--color-border)] px-3 py-2 text-xs leading-5"
                  value={state.instructions}
                  onChange={(event) => update({ instructions: event.target.value })}
                />
              </label>

              {state.generationRules.length > 0 && (
                <div className="rounded-[8px] bg-[var(--color-surface-muted)] p-3 text-xs text-[var(--color-text-muted)]">
                  <p className="font-semibold text-[var(--color-text)]">
                    Auto-generate breakdown
                  </p>
                  <p className="mt-1">
                    {state.generationRules
                      .map((rule) => `${rule.count} × ${rule.marks}m`)
                      .join(", ")}
                  </p>
                </div>
              )}
            </aside>

            <main className="min-w-0">
              <PaperCanvas
                questions={state.questions}
                removeQuestion={removeQuestion}
                setOrTarget={setOrTarget}
                orTarget={orTarget}
                template={state.template || {}}
                schoolName={state.schoolName || ""}
                examName={state.examName || state.title}
                paperTitle={state.title}
                className={state.className || state.class}
                subjectName={state.subjectName || state.subject}
                examDate={state.examDate || ""}
                duration={state.duration || ""}
                totalMarks={state.totalMarks}
                instructions={state.instructions}
              />
            </main>

            <aside className="rounded-[12px] border border-[var(--color-border)] bg-white p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--color-brand)]">
                  Question bank
                </h2>
                <span className="rounded-full bg-[var(--color-paper-100)] px-2.5 py-1 text-xs font-semibold text-[var(--color-brand)]">
                  {bankMeta.total}
                </span>
              </div>

              {orTarget && (
                <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-3 text-xs text-orange-800">
                  Choose a question below to add as an OR alternative for Q
                  {state.questions.findIndex((q) => q.id === orTarget.id) + 1}.
                  <button
                    type="button"
                    onClick={() => setOrTarget(null)}
                    className="ml-2 font-semibold underline"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2">
                <input
                  className="col-span-2 rounded-[8px] border border-[var(--color-border)] px-3 py-2 text-sm"
                  placeholder="Search questions"
                  value={bankFilters.search}
                  onChange={(event) =>
                    changeBankFilter({ search: event.target.value })
                  }
                />
                <select
                  className="rounded-[8px] border border-[var(--color-border)] px-3 py-2 text-sm"
                  value={bankFilters.marks}
                  onChange={(event) =>
                    changeBankFilter({ marks: event.target.value })
                  }
                >
                  {["All", "1", "2", "3", "4", "5", "8", "10"].map((value) => (
                    <option key={value} value={value}>
                      {value === "All" ? "All marks" : `${value} marks`}
                    </option>
                  ))}
                </select>
                <select
                  className="rounded-[8px] border border-[var(--color-border)] px-3 py-2 text-sm"
                  value={bankFilters.type}
                  onChange={(event) =>
                    changeBankFilter({ type: event.target.value })
                  }
                >
                  {["All", "Question", "MCQ", "Short Answer", "Long Answer"].map(
                    (value) => (
                      <option key={value} value={value}>
                        {value === "All" ? "All types" : value}
                      </option>
                    )
                  )}
                </select>
              </div>

              {bankError && (
                <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  {bankError}
                </p>
              )}

              <div className="mt-4 space-y-3">
                {bankLoading && (
                  <p className="text-sm text-[var(--color-text-muted)]">
                    Loading questions…
                  </p>
                )}
                {!bankLoading && visibleBankQuestions.length === 0 && !bankError && (
                  <p className="rounded-lg border border-dashed border-[var(--color-border)] p-4 text-center text-sm text-[var(--color-text-muted)]">
                    No matching questions are available.
                  </p>
                )}
                {visibleBankQuestions.map((question) => (
                  <div key={question.id} className="space-y-2">
                    <QuestionCard question={question} />
                    <button
                      type="button"
                      onClick={() => addQuestion(question)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-[7px] border border-[var(--color-brand)] px-3 py-2 text-xs font-semibold text-[var(--color-brand)] hover:bg-[var(--color-paper-50)]"
                    >
                      {orTarget ? <RotateCcw size={14} /> : <Plus size={14} />}
                      {orTarget ? "Add as OR" : "Add to paper"}
                    </button>
                  </div>
                ))}
              </div>

              {bankMeta.totalPages > 1 && (
                <div className="mt-5 flex items-center justify-between border-t border-[var(--color-border)] pt-4 text-xs">
                  <button
                    type="button"
                    disabled={bankFilters.page <= 1}
                    onClick={() =>
                      setBankFilters((previous) => ({
                        ...previous,
                        page: Math.max(1, previous.page - 1),
                      }))
                    }
                    className="rounded-[7px] border border-[var(--color-border)] px-3 py-2 font-semibold disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-[var(--color-text-muted)]">
                    Page {bankFilters.page} of {bankMeta.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={bankFilters.page >= bankMeta.totalPages}
                    onClick={() =>
                      setBankFilters((previous) => ({
                        ...previous,
                        page: Math.min(bankMeta.totalPages, previous.page + 1),
                      }))
                    }
                    className="rounded-[7px] border border-[var(--color-border)] px-3 py-2 font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </aside>
          </div>
        </div>
      </DndContext>
    </DashboardLayout>
  );
}
