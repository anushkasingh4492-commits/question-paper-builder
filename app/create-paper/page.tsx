
"use client";

import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import { replacePaperState } from "@/lib/paperState";
import { useEffect, useMemo, useState, useRef } from "react";
import { currentUser } from "@/lib/auth-client";
import { BOARD_NAMES, CLASS_LABELS, DIFFICULTY_LABELS, QUESTION_TYPES, SUBJECTS_BY_CLASS } from "@/lib/constants/curriculum";
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Shuffle,
} from "lucide-react";

export default function CreatePaper() {
  const router = useRouter();
  const [questions, setQuestions] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/questions?metadata=true")
      .then((response) => response.ok ? response.json() : Promise.reject(response))
      .then((data) => setQuestions(Array.isArray(data.questions) ? data.questions : []))
      .catch(() => setQuestions([]));
  }, []);

  // --------------------------------------------------
  // Load user session & populate dropdowns from subscription
  // --------------------------------------------------

  const userSubscriptionRef = useRef({
    boards: [] as string[],
    classes: [] as string[],
    subjects: [] as string[],
  });

  useEffect(() => {
    (async () => {
      const user = await currentUser();
      if (!user) return;

      userSubscriptionRef.current = {
        boards: user.subscriptions?.boards || [],
        classes: user.subscriptions?.classes || [],
        subjects: user.subscriptions?.subjects || [],
      };

      setBoard(user.subscriptions?.boards[0] || "");
      setStudentClass(user.subscriptions?.classes[0] || "");
      setSubject(user.subscriptions?.subjects[0] || "");
    })();
  }, []);

  // --------------------------------------------------
  // State
  // --------------------------------------------------

  const [board, setBoard] = useState<string>("");
  const [studentClass, setStudentClass] = useState<string>("");
  const [subject, setSubject] = useState("");

  const [paperType, setPaperType] = useState("Class Test");
  const [examGroup, setExamGroup] = useState("Internal");
  const [testName, setTestName] = useState("");
  const [mode, setMode] = useState<"manual" | "auto">("manual");
  type GenerationRule = { count: number; marks: number };
  const [generationRules, setGenerationRules] = useState<GenerationRule[]>([
    { count: 5, marks: 1 },
    { count: 3, marks: 2 },
    { count: 1, marks: 5 },
  ]);

  const [selectedChapters, setSelectedChapters] = useState<string[]>([]);
  const [showChapters, setShowChapters] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // --------------------------------------------------
  // Load saved values
  // --------------------------------------------------

  useEffect(() => {
    localStorage.removeItem("paperDraftId");
    const savedBoard = localStorage.getItem("board");
    const savedClass = localStorage.getItem("class");
    const savedSubject = localStorage.getItem("subject");
    setBoard(prev => prev || (savedBoard || ""));
    setStudentClass(prev => prev || (savedClass || ""));
    setSubject(prev => prev || (savedSubject || ""));
    const savedMode = localStorage.getItem("mode");

    if (savedMode === "manual" || savedMode === "auto") {
      setMode(savedMode);
    }

    const savedRules = localStorage.getItem("generationRules");

    if (savedRules) {
      try {
        const parsed = JSON.parse(savedRules);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setGenerationRules(
            parsed
              .map((rule) => ({
                count: Math.max(1, Number(rule?.count) || 1),
                marks: Math.max(1, Number(rule?.marks) || 1),
              }))
              .filter((rule) => Number.isFinite(rule.count) && Number.isFinite(rule.marks))
          );
        }
      } catch {
        // Keep the default generation rule.
      }
    }
  }, []);

  // --------------------------------------------------
  // Dropdown data
  // --------------------------------------------------

const boards = useMemo(() => {
    // Use teacher's assigned boards from subscription, fallback to master constants filtered by questions
    const assignedBoards = userSubscriptionRef.current.boards;
    if (assignedBoards && assignedBoards.length > 0) {
      return assignedBoards.filter((b) => "CBSE" === b || "ICSE" === b || "MHTCET" === b);
    }
    // Use master board constants, filtered by what's available in questions
    const availableBoards = [
      ...new Set(
        questions.map((q: any) => q.curriculum)
      ),
    ];
    return BOARD_NAMES.filter((b) => availableBoards.includes(b));
  }, [questions]);

  const classes = useMemo(() => {
    // Use teacher's assigned classes from subscription, fallback to master class labels filtered by questions
    const assignedClasses = userSubscriptionRef.current.classes;
    if (assignedClasses && assignedClasses.length > 0) {
      return CLASS_LABELS.filter((c) => assignedClasses.includes(c));
    }
    // Use master class labels, filtered by what's available in questions
    const availableClasses = Array.from(
      new Set(
        questions
          .map((q: any) => q.class)
          .filter(
            (c) =>
              c !== undefined &&
              c !== null &&
              c !== ""
          )
      )
    );
    return CLASS_LABELS.filter((c) => availableClasses.includes(c));
  }, [questions]);

  const subjects = useMemo(() => {
    // Use teacher's assigned subjects, dynamically filtered by chosen class and board
    const assignedBoards = userSubscriptionRef.current.boards;
    const assignedClasses = userSubscriptionRef.current.classes;
    const assignedSubjects = userSubscriptionRef.current.subjects;
    if (assignedBoards && assignedClasses && assignedBoards.length > 0 && assignedClasses.length > 0) {
      // Get subjects assigned to the chosen class per SUBJECTS_BY_CLASS
      const classSpecificSubjects = SUBJECTS_BY_CLASS[studentClass as keyof typeof SUBJECTS_BY_CLASS] || [];
      // Filter to only show subjects that are in both the class-specific list AND the teacher's assigned subjects
      return classSpecificSubjects.filter((s: string) => assignedSubjects.includes(s));
    }
    // Fallback: filter from questions based on board and class
    return [
      ...new Set(
        questions
          .filter(
            (q: any) =>
              (!board || q.curriculum === board) &&
              (!studentClass || q.class === Number(studentClass))
          )
          .map((q: any) => q.subject)
      ),
    ];
  }, [questions, board, studentClass]);

  const chapters = useMemo(() => {
    return [
      ...new Set(
        questions
          .filter(
            (q: any) =>
              (!board ||
                q.curriculum === board) &&
              (!studentClass ||
                q.class === Number(studentClass)) &&
              (!subject ||
                q.subject === subject)
          )
          .map((q: any) => q.chapter.title)
      ),
    ];
  }, [
    questions,
    board,
    studentClass,
    subject,
  ]);

  // --------------------------------------------------
  // Chapter selection
  // --------------------------------------------------

  const toggleChapter = (chapter: string) => {
    setSelectedChapters((prev) =>
      prev.includes(chapter)
        ? prev.filter((c) => c !== chapter)
        : [...prev, chapter]
    );
  };

  const allChaptersSelected =
    [...new Set(chapters)].length > 0 &&
    [...new Set(chapters)].every((chapter) =>
      selectedChapters.includes(chapter)
    );

  // --------------------------------------------------
  // Question generation
  // --------------------------------------------------

  function shuffle<T>(arr: T[]) {
    const copy = [...arr];

    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [copy[i], copy[j]] = [
        copy[j],
        copy[i],
      ];
    }

    return copy;
  }

  async function getFilteredQuestions(marks?: number) {
    const all: any[] = [];
    let page = 1;
    while (true) {
      const params = new URLSearchParams({
        board,
        class: studentClass,
        subject,
        chapters: selectedChapters.join(","),
        page: String(page),
        pageSize: "100",
      });
      if (marks !== undefined) params.set("marks", String(marks));

      const response = await fetch(`/api/questions?${params}`);
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load questions.");
      }

      const batch = Array.isArray(data.questions) ? data.questions : [];
      all.push(...batch);
      if (all.length >= Number(data.total || 0) || batch.length === 0) break;
      page += 1;
    }
    return all;
  }

  // --------------------------------------------------
  // Save & proceed
  // --------------------------------------------------

  const handleProceed = async () => {
    setError("");

    if (!testName.trim()) {
      setError("Enter a test name before continuing.");
      return;
    }

    if (!board || !studentClass || !subject || selectedChapters.length === 0) {
      setError("Choose a board, class, subject and at least one chapter.");
      return;
    }

    if (selectedChapters.length === 0) {
      setError("Select at least one chapter before proceeding.");
      return;
    }

    const totalGeneratedMarks = generationRules.reduce(
      (sum, rule) => sum + rule.count * rule.marks,
      0
    );

    setBusy(true);

    try {
      const generated: any[] = [];

      if (mode === "auto") {
        const usedIds = new Set<string>();

        for (const rule of generationRules) {
          const filtered = await getFilteredQuestions(rule.marks);
          const matching = shuffle(
            filtered.filter(
              (question: any) =>
                !usedIds.has(String(question.id)) &&
                Number(question.marks ?? question.mark ?? 1) === rule.marks
            )
          );

          if (matching.length < rule.count) {
            throw new Error(
              `Only ${matching.length} question(s) with ${rule.marks} mark(s) are available, but ${rule.count} were requested.`
            );
          }

          for (const question of matching.slice(0, rule.count)) {
            generated.push(question);
            usedIds.add(String(question.id));
          }
        }
      }

      replacePaperState({
        title: testName.trim(),
        paperTitle: testName.trim(),
        testName: testName.trim(),
        examName: testName.trim(),
        board,
        class: studentClass,
        className: studentClass,
        subject,
        subjectName: subject,
        paperType,
        examGroup,
        mode,
        generationRules,
        totalMarks: totalGeneratedMarks,
        chapters: selectedChapters,
        questions: generated,
      });

      router.push("/builders");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to prepare the paper. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-7xl">

        {/* ------------------------------------------
            Header
        ------------------------------------------- */}

        <div className="mb-8">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] bg-[var(--color-brand)] text-white">
              <FileText size={21} />
            </div>

            <div>
              <p className="mb-1 text-sm font-medium text-[var(--color-brand)]">
                Assessment creation
              </p>

              <h1
                className="text-4xl font-semibold text-[var(--color-text)]"
                style={{
                  fontFamily:
                    "Source Serif 4, serif",
                }}
              >
                Create paper
              </h1>

              <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
                Set the paper details and choose
                the questions you want to use.
              </p>
            </div>
          </div>
        </div>

        {/* ------------------------------------------
            Main card
        ------------------------------------------- */}

        <div className="rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)] lg:p-8">

          {/* ----------------------------------------
              Step indicator
          ----------------------------------------- */}

          <div className="mb-8 flex items-center gap-3 border-b border-[var(--color-border)] pb-6">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-brand)] text-xs font-semibold text-white">
                1
              </span>

              <span className="text-sm font-semibold text-[var(--color-text)]">
                Details
              </span>
            </div>

            <ArrowRight
              size={16}
              className="text-[var(--color-text-muted)]"
            />

            <div className="flex items-center gap-2 text-[var(--color-text-muted)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--color-border)] text-xs font-semibold">
                2
              </span>

              <span className="text-sm">
                Questions
              </span>
            </div>

            <ArrowRight
              size={16}
              className="text-[var(--color-text-muted)]"
            />

            <div className="flex items-center gap-2 text-[var(--color-text-muted)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--color-border)] text-xs font-semibold">
                3
              </span>

              <span className="text-sm">
                Preview
              </span>
            </div>
          </div>

          {/* ----------------------------------------
              Generation mode
          ----------------------------------------- */}

          <section className="mb-8">
            <div className="mb-4">
              <h2
                className="text-xl font-semibold text-[var(--color-text)]"
                style={{
                  fontFamily:
                    "Source Serif 4, serif",
                }}
              >
                Question selection
              </h2>

              <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                Choose how questions should be
                added to the paper.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">

              <button
                type="button"
                onClick={() => setMode("manual")}
                className={`rounded-[8px] border p-4 text-left transition-colors duration-150 ${
                  mode === "manual"
                    ? "border-[var(--color-brand)] bg-[var(--color-paper-50)]"
                    : "border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-paper-50)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[var(--color-text)]">
                      Cherry pick
                    </p>

                    <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                      Choose questions manually
                      in the builder.
                    </p>
                  </div>

                  {mode === "manual" && (
                    <Check
                      size={19}
                      className="text-[var(--color-brand)]"
                    />
                  )}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode("auto")}
                className={`rounded-[8px] border p-4 text-left transition-colors duration-150 ${
                  mode === "auto"
                    ? "border-[var(--color-brand)] bg-[var(--color-paper-50)]"
                    : "border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-paper-50)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[var(--color-text)]">
                      Auto generate
                    </p>

                    <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                      Automatically select questions
                      from your filters.
                    </p>
                  </div>

                  {mode === "auto" && (
                    <Shuffle
                      size={19}
                      className="text-[var(--color-brand)]"
                    />
                  )}
                </div>
              </button>

            </div>
          </section>

          {mode === "auto" && (
            <section className="mb-8 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    className="text-xl font-semibold text-[var(--color-text)]"
                    style={{ fontFamily: "Source Serif 4, serif" }}
                  >
                    Automatic question distribution
                  </h2>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    Add as many mark groups as you need. For example: 5 questions × 3 marks and 2 questions × 5 marks.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setGenerationRules((rules) => [
                      ...rules,
                      { count: 1, marks: 1 },
                    ])
                  }
                  className="shrink-0 rounded-[8px] border border-[var(--color-brand)] px-4 py-2 text-sm font-semibold text-[var(--color-brand)] hover:bg-[var(--color-paper-50)]"
                >
                  + Add marks group
                </button>
              </div>

              <div className="mt-5 space-y-3">
                {generationRules.map((rule, index) => (
                  <div
                    key={`${index}-${rule.marks}`}
                    className="grid grid-cols-[1fr_1fr_auto] items-end gap-3 rounded-[10px] border border-[var(--color-border)] bg-white p-4"
                  >
                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                        Number of questions
                      </label>
                      <select
                        value={rule.count}
                        onChange={(e) =>
                          setGenerationRules((rules) =>
                            rules.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, count: Number(e.target.value) }
                                : item
                            )
                          )
                        }
                        className="w-full rounded-[8px] border border-[var(--color-border)] bg-white px-3 py-2.5 text-sm"
                      >
                        {Array.from({ length: 30 }, (_, i) => i + 1).map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                        Marks per question
                      </label>
                      <select
                        value={rule.marks}
                        onChange={(e) =>
                          setGenerationRules((rules) =>
                            rules.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, marks: Number(e.target.value) }
                                : item
                            )
                          )
                        }
                        className="w-full rounded-[8px] border border-[var(--color-border)] bg-white px-3 py-2.5 text-sm"
                      >
                        {[1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20].map((value) => (
                          <option key={value} value={value}>
                            {value} marks
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      disabled={generationRules.length === 1}
                      onClick={() =>
                        setGenerationRules((rules) =>
                          rules.filter((_, itemIndex) => itemIndex !== index)
                        )
                      }
                      className="h-[42px] rounded-[8px] border border-red-200 px-3 text-sm font-semibold text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-4 text-sm text-[var(--color-text-muted)]">
                <span>Questions: <strong className="text-[var(--color-text)]">{generationRules.reduce((sum, rule) => sum + rule.count, 0)}</strong></span>
                <span>Total marks: <strong className="text-[var(--color-text)]">{generationRules.reduce((sum, rule) => sum + rule.count * rule.marks, 0)}</strong></span>
              </div>
            </section>
          )}

          <section className="border-t border-[var(--color-border)] pt-8">

            <div className="mb-5">
              <h2
                className="text-xl font-semibold text-[var(--color-text)]"
                style={{
                  fontFamily:
                    "Source Serif 4, serif",
                }}
              >
                Paper details
              </h2>

              <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                Define the academic context for
                this paper.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">

              {/* Board */}
              <div>
                <label
                  htmlFor="board"
                  className="mb-2 block text-sm font-medium text-[var(--color-text)]"
                >
                  Board
                </label>

                <div className="relative">
                  <select
                    id="board"
                    value={board}
                    onChange={(e) => {
                      setShowChapters(false);
                      setBoard(e.target.value);
                      setStudentClass("");
                      setSubject("");
                      setSelectedChapters([]);
                    }}
                    className="w-full appearance-none rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 pr-10 text-sm text-[var(--color-text)] outline-none transition-colors duration-150 focus:border-[var(--color-brand)]"
                  >
                    <option value="">
                      Select board
                    </option>

                    {boards.map(
                      (b: any, index: number) => (
                        <option
                          key={`${b}-${index}`}
                          value={b}
                        >
                          {b}
                        </option>
                      )
                    )}
                  </select>

                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
                  />
                </div>
              </div>

              {/* Class */}
              <div>
                <label
                  htmlFor="class"
                  className="mb-2 block text-sm font-medium text-[var(--color-text)]"
                >
                  Class
                </label>

                <div className="relative">
                  <select
                    id="class"
                    value={studentClass}
                    onChange={(e) => {
                      setShowChapters(false);
                      setStudentClass(e.target.value);
                      setSubject("");
                      setSelectedChapters([]);
                    }}
                    className="w-full appearance-none rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 pr-10 text-sm text-[var(--color-text)] outline-none transition-colors duration-150 focus:border-[var(--color-brand)]"
                  >
                    <option value="">
                      Select class
                    </option>

                    {[...new Set(classes)].map(
                      (c: any) => (
                        <option
                          key={c}
                          value={c}
                        >
                          {c}
                        </option>
                      )
                    )}
                  </select>

                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
                  />
                </div>
              </div>

              {/* Subject */}
              <div>
                <label
                  htmlFor="subject"
                  className="mb-2 block text-sm font-medium text-[var(--color-text)]"
                >
                  Subject
                </label>

                <div className="relative">
                  <select
                    id="subject"
                    value={subject}
                    onChange={(e) => {
                      setShowChapters(false);
                      setSubject(e.target.value);
                    }}
                    className="w-full appearance-none rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 pr-10 text-sm text-[var(--color-text)] outline-none transition-colors duration-150 focus:border-[var(--color-brand)]"
                  >
                    <option value="">
                      Select subject
                    </option>

                    {[...new Set(subjects)].map(
                      (s: any) => (
                        <option
                          key={s}
                          value={s}
                        >
                          {s}
                        </option>
                      )
                    )}
                  </select>

                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
                  />
                </div>
              </div>

              {/* Paper type */}
              <div>
                <label
                  htmlFor="paper-type"
                  className="mb-2 block text-sm font-medium text-[var(--color-text)]"
                >
                  Paper type
                </label>

                <div className="relative">
                  <select
                    id="paper-type"
                    value={paperType}
                    onChange={(e) =>
                      setPaperType(e.target.value)
                    }
                    className="w-full appearance-none rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 pr-10 text-sm text-[var(--color-text)] outline-none transition-colors duration-150 focus:border-[var(--color-brand)]"
                  >
                    <option>Class Test</option>
                    <option>Unit Test</option>
                    <option>Half Yearly</option>
                    <option>Final Exam</option>
                  </select>

                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
                  />
                </div>
              </div>

              {/* Exam group */}
              <div>
                <label
                  htmlFor="exam-group"
                  className="mb-2 block text-sm font-medium text-[var(--color-text)]"
                >
                  Exam group
                </label>

                <div className="relative">
                  <select
                    id="exam-group"
                    value={examGroup}
                    onChange={(e) =>
                      setExamGroup(e.target.value)
                    }
                    className="w-full appearance-none rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 pr-10 text-sm text-[var(--color-text)] outline-none transition-colors duration-150 focus:border-[var(--color-brand)]"
                  >
                    <option value="Assignment">
                      Assignment
                    </option>

                    <option value="Test">
                      Test
                    </option>
                  </select>

                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
                  />
                </div>
              </div>

            </div>

            {/* Test name */}
            <div className="mt-6">
              <label
                htmlFor="test-name"
                className="mb-2 block text-sm font-medium text-[var(--color-text)]"
              >
                Test name
              </label>

              <input
                id="test-name"
                type="text"
                placeholder="Enter test name"
                value={testName}
                onChange={(e) =>
                  setTestName(e.target.value)
                }
                className="w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm text-[var(--color-text)] outline-none transition-colors duration-150 placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-brand)]"
              />
            </div>
          </section>

          {/* ----------------------------------------
              Chapters
          ----------------------------------------- */}

          <section className="mt-8 border-t border-[var(--color-border)] pt-8">

            <div className="mb-4">
              <h2
                className="text-xl font-semibold text-[var(--color-text)]"
                style={{
                  fontFamily:
                    "Source Serif 4, serif",
                }}
              >
                Available chapters
              </h2>

              <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                Select one or more chapters for
                this paper.
              </p>
            </div>

            {!showChapters ? (
              <button
                type="button"
                onClick={() => setShowChapters(true)}
                className="rounded-[8px] bg-[var(--color-brand)] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[var(--color-brand-dark)]"
              >
                Show chapters
              </button>
            ) : (
              <>
              <div className="mb-4 flex items-center gap-3">
  <input
    id="select-all-chapters"
    type="checkbox"
   checked={allChaptersSelected}
    onChange={(e) => {
      if (e.target.checked) {
        setSelectedChapters(
          [...new Set(chapters)].map(String)
        );
      } else {
        setSelectedChapters([]);
      }
    }}
    className="h-4 w-4"
  />

  <label
    htmlFor="select-all-chapters"
    className="font-medium cursor-pointer"
  >
    Select All Chapters
  </label>
</div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {[...new Set(chapters)].map(
                    (chapter: any) => {
                      const selected =
                        selectedChapters.includes(
                          chapter
                        );

                      return (
                        <button
                          type="button"
                          key={chapter}
                          onClick={() =>
                            toggleChapter(chapter)
                          }
                          className={`rounded-[8px] border p-3 text-left text-sm transition-colors duration-150 ${
                            selected
                              ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white"
                              : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-brand)] hover:bg-[var(--color-paper-50)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span>
                              {chapter}
                            </span>

                            {selected && (
                              <Check
                                size={16}
                                className="shrink-0"
                              />
                            )}
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>

                <p className="mt-4 text-sm text-[var(--color-text-muted)]">
                  Selected chapters:{" "}
                  <span className="font-semibold text-[var(--color-text)]">
                    {selectedChapters.length}
                  </span>
                </p>
              </>
            )}
          </section>

          {error && (
            <p
              role="alert"
              className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              {error}
            </p>
          )}

          {/* ----------------------------------------
              Footer action
          ----------------------------------------- */}

          <div className="mt-8 flex flex-col gap-4 border-t border-[var(--color-border)] pt-6 sm:flex-row sm:items-center sm:justify-between">

            <p className="text-sm text-[var(--color-text-muted)]">
              Your selections will be saved before
              opening the question builder.
            </p>

            <button
              type="button"
              onClick={handleProceed}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-[var(--color-brand)] px-7 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[var(--color-brand-dark)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Preparing paper…" : "Save & proceed"}
              {!busy && <ArrowRight size={17} />}
            </button>

          </div>

        </div>
      </div>
    </DashboardLayout>
  );
}
