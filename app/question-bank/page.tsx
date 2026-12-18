"use client";

import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { BOARD_NAMES, CLASS_LABELS, DIFFICULTY_LABELS, QUESTION_TYPES } from "@/lib/constants/curriculum";
import {
  BookOpen,
  ChevronLeft,
  Search,
  Plus,
} from "lucide-react";

export default function QuestionBankPage() {
  const [course, setCourse] = useState("");
  const [className, setClassName] = useState("");
  const [subject, setSubject] = useState("");
  const [search, setSearch] = useState("");
  const [selectedChapter, setSelectedChapter] = useState("");

  const [questions, setQuestions] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // Load only the metadata allowed by the user's subscription.
  useEffect(() => {
    fetch("/api/questions?metadata=true", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Could not load subjects.");
        return response.json();
      })
      .then((data) => setCatalog(data.catalog || []))
      .catch(() => setCatalog([]));
  }, []);

  // Load one page of questions for the selected chapter.
  useEffect(() => {
    if (!course || !className || !subject || !selectedChapter) {
      setQuestions([]);
      setTotalQuestions(0);
      setTotalPages(0);
      return;
    }

    const controller = new AbortController();

    const params = new URLSearchParams({
      board: course,
      class: className,
      subject,
      chapter: selectedChapter,
      page: String(page),
      pageSize: "25",
    });

    setLoadingQuestions(true);

    fetch(`/api/questions?${params}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("Could not load questions.");
        return response.json();
      })
      .then((data) => {
        setQuestions(data.questions || []);
        setTotalQuestions(data.total || 0);
        setTotalPages(data.totalPages || 0);
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setQuestions([]);
          setTotalQuestions(0);
          setTotalPages(0);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingQuestions(false);
      });

    return () => controller.abort();
  }, [course, className, subject, selectedChapter, page]);

  const boards = useMemo(() => {
    // Use master board constants, filtered by what's in catalog
    const available = [...new Set(catalog.map((item) => item.board).filter(Boolean))];
    return BOARD_NAMES.filter((b) => available.includes(b));
  }, [catalog]);

  const classes = useMemo(() => {
    // Use master class labels, filtered by what's in catalog for selected board
    const available = catalog
      .filter((item) => item.board === course)
      .map((item) => String(item.class));
    return CLASS_LABELS.filter((c) => available.includes(c));
  }, [catalog, course]);

  const subjects = useMemo(() => {
    // Filter catalog by board, class, then get subjects
    const filtered = catalog.filter((item) =>
      item.board === course && String(item.class) === className
    );
    const available = [...new Set(filtered.map((item) => item.subject))];
    // Hide near-empty subjects (fewer than 5 questions)
    return available.filter((s) => available.filter((x) => x === s).length >= 5);
  }, [catalog, course, className]);

  const chapters = useMemo(() => {
    // Filter catalog by board, class, subject
    const filtered = catalog.filter((item) =>
      item.board === course &&
      String(item.class) === className &&
      item.subject === subject
    );
    const available = [...new Set(filtered.map((item) => item.chapter).filter(Boolean))];
    return available.filter((c) => available.filter((x) => x === c).length >= 1);
  }, [catalog, course, className, subject]);



  const filteredChapters = chapters.filter((chapter) =>
    chapter.toLowerCase().includes(search.toLowerCase())
  );

  const chapterQuestions = questions;

  const handleBoardChange = (value: string) => {
    setPage(1);
    setCourse(value);
    setClassName("");
    setSubject("");
    setSelectedChapter("");
  };

  const handleClassChange = (value: string) => {
    setPage(1);
    setClassName(value);
    setSubject("");
    setSelectedChapter("");
  };

  const handleSubjectChange = (value: string) => {
    setPage(1);
    setSubject(value);
    setSelectedChapter("");
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl">

        {/* Header */}
        <div className="mb-7">
          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--color-brand)] text-white">
              <BookOpen size={20} />
            </div>

            <div>
              <h1
                className="text-3xl font-semibold text-[var(--color-text)]"
                style={{
                  fontFamily: "Source Serif 4, serif",
                }}
              >
                Question Bank
              </h1>

              <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                Browse questions by board, class and subject.
              </p>
            </div>

          </div>
        </div>

        {/* Filters */}
        <div className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">

          <div className="grid gap-4 md:grid-cols-3">

            {/* Board */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Board
              </label>

              <select
                value={course}
                onChange={(e) =>
                  handleBoardChange(e.target.value)
                }
                className="w-full rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-paper-0)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-brand)]"
              >
                {boards.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Class */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Class
              </label>

              <select
                value={className}
                onChange={(e) =>
                  handleClassChange(e.target.value)
                }
                className="w-full rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-paper-0)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-brand)]"
              >
                <option value="">
                  Select Class
                </option>

                {classes.map((item) => (
                  <option key={item} value={item}>
                    Class {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Subject */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Subject
              </label>

              <select
                value={subject}
                onChange={(e) =>
                  handleSubjectChange(e.target.value)
                }
                className="w-full rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-paper-0)] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-brand)]"
              >
                <option value="">
                  Select Subject
                </option>

                {subjects.map((s) => (
                  <option
                    key={s}
                    value={s}
                  >
                    {s}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Search */}
          {subject && !selectedChapter && (
            <div className="mt-4 relative">

              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
              />

              <input
                type="text"
                placeholder="Search chapters..."
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                className="w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-paper-0)] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[var(--color-brand)]"
              />

            </div>
          )}

        </div>

        {/* Chapter View */}
        {!selectedChapter ? (

          <div className="mt-7">

            {!subject ? (

              <div className="rounded-[14px] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-muted)] px-6 py-12 text-center">

                <BookOpen
                  size={30}
                  className="mx-auto mb-3 text-[var(--color-text-muted)]"
                />

                <h2
                  className="text-xl font-semibold"
                  style={{
                    fontFamily:
                      "Source Serif 4, serif",
                  }}
                >
                  Select a subject
                </h2>

                <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                  Choose a subject to view its chapters.
                </p>

              </div>

            ) : (

              <>
                <div className="mb-4">

                  <h2
                    className="text-xl font-semibold"
                    style={{
                      fontFamily:
                        "Source Serif 4, serif",
                    }}
                  >
                    Chapters
                  </h2>

                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    {filteredChapters.length} chapters available
                  </p>

                </div>

                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">

                  {filteredChapters.map(
                    (chapter, index) => (

                      <button
                        key={chapter}
                        type="button"
                        onClick={() =>
                          setSelectedChapter(chapter)
                        }
                        className="group flex items-center justify-between rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-left shadow-[var(--shadow-card)] transition-colors hover:border-[var(--color-brand-soft)] hover:bg-[var(--color-paper-0)]"
                      >

                        <div className="flex items-center gap-4">

                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--color-paper-100)] text-sm font-semibold text-[var(--color-brand)]">
                            {index + 1}
                          </div>

                          <div>

                            <h3 className="font-medium">
                              {chapter}
                            </h3>

                            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                              View questions
                            </p>

                          </div>

                        </div>

                        <Plus
                          size={18}
                          className="text-[var(--color-text-muted)] group-hover:text-[var(--color-brand)]"
                        />

                      </button>

                    )
                  )}

                </div>
              </>

            )}

          </div>

        ) : (

          /* Questions */
          <div className="mt-7">

            <button
              onClick={() =>
                setSelectedChapter("")
              }
              className="mb-5 flex items-center gap-2 text-sm font-medium text-[var(--color-brand)] hover:underline"
            >
              <ChevronLeft size={17} />
              Back to chapters
            </button>

            <div className="mb-5">

              <h2
                className="text-2xl font-semibold"
                style={{
                  fontFamily:
                    "Source Serif 4, serif",
                }}
              >
                {selectedChapter}
              </h2>

              <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                {totalQuestions} questions · Page {page} of {totalPages || 1}
              </p>

            </div>

            <div className="space-y-4">

              {chapterQuestions.map(
                (question, index) => (

                  <div
                    key={question.id}
                    className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]"
                  >

                    <div className="flex items-start justify-between gap-4">

                      <div className="flex gap-4">

                        <div className="font-semibold text-[var(--color-brand)]">
                          Q{index + 1}
                        </div>

                        <div>

                          <p className="leading-relaxed text-[var(--color-text)]">
                            {question.stem}
                          </p>

                          {question.options && (
                            <div className="mt-4 grid gap-2 md:grid-cols-2">

                              {question.options.map(
                                (
                                  option: any,
                                  optionIndex: number
                                ) => (

                                  <div
                                    key={optionIndex}
                                    className="rounded-[8px] border border-[var(--color-border)] bg-[var(--color-paper-50)] px-3 py-2 text-sm"
                                  >
                                    {typeof option ===
                                    "string"
                                      ? option
                                      : option.text}
                                  </div>

                                )
                              )}

                            </div>
                          )}

                        </div>

                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const existing = JSON.parse(
                            localStorage.getItem("questionBankSelection") || "[]"
                          );

                          const alreadyAdded = existing.some(
                            (q: any) => q.id === question.id
                          );

                          if (!alreadyAdded) {
                            existing.push(question);

                            localStorage.setItem(
                              "questionBankSelection",
                              JSON.stringify(existing)
                            );
                          }

                          alert(
                            "Question selected. We will connect this to the paper builder next."
                          );
                          window.location.href = "/builders";
                        }}
                        className="flex shrink-0 items-center gap-2 rounded-[8px] bg-[var(--color-brand)] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-brand-dark)]"
                      >
                        <Plus size={16} />
                        Add
                      </button>

                    </div>

                  </div>

                )
              )}

            </div>

            {loadingQuestions && (
              <p className="mt-4 text-sm text-[var(--color-text-muted)]">
                Loading questions...
              </p>
            )}

            {!loadingQuestions && chapterQuestions.length === 0 && (
              <p className="mt-4 text-sm text-[var(--color-text-muted)]">
                No questions found in this chapter.
              </p>
            )}

            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between">
                <button
                  type="button"
                  disabled={page <= 1 || loadingQuestions}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="rounded-[8px] border border-[var(--color-border)] px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="text-sm text-[var(--color-text-muted)]">
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={page >= totalPages || loadingQuestions}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  className="rounded-[8px] border border-[var(--color-border)] px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}

          </div>

        )}

      </div>
    </DashboardLayout>
  );
}
