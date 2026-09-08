"use client";

import { useEffect, useMemo, useState } from "react";

import DashboardLayout from "@/components/DashboardLayout";
import PaperCanvas from "@/components/builder/PaperCanvas";
import QuestionCard from "@/components/builder/QuestionCard";

import { getQuestions } from "@/lib/loader";
import type { Question } from "@/types/question";

import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  closestCenter,
} from "@dnd-kit/core";

import { arrayMove } from "@dnd-kit/sortable";

/* =========================================================
   HELPERS
========================================================= */

function normalizeText(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}
function shuffle<T>(arr: T[]) {
  const copy = [...arr];

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}
function getQuestionChapter(question: Question) {
  return String(
    (question as any)?.chapter?.title ?? ""
  ).trim();
}

function getQuestionDifficulty(question: Question) {
  const value = String(
    (question as any)?.difficulty ?? ""
  ).trim();

  if (!value) {
    return "Not specified";
  }

  const normalized = value.toLowerCase();

  if (normalized === "easy") {
    return "Easy";
  }

  if (normalized === "medium") {
    return "Medium";
  }

  if (
    normalized === "hard" ||
    normalized === "difficult"
  ) {
    return "Hard";
  }

  return value;
}

function getQuestionType(question: Question) {
  const value = (question as any)?.type;

  if (!value) {
    return "MCQ";
  }

  return String(value);
}

function isPYQ(question: Question) {
  const q = question as any;

  return (
    String(q?.source_type ?? "").toUpperCase() ===
      "PYQ" ||
    String(q?.question_type ?? "").toUpperCase() ===
      "PYQ" ||
    String(q?.type ?? "").toUpperCase() === "PYQ"
  );
}

/* =========================================================
   BUILDERS PAGE
========================================================= */

export default function BuildersPage() {
  /* =======================================================
     PAPER DETAILS
  ======================================================= */

  const [schoolName, setSchoolName] = useState(
    "ABC PUBLIC SCHOOL"
  );

  const [examName, setExamName] = useState(
    "UNIT TEST - I"
  );

  const [className, setClassName] = useState(
    "Class IX"
  );

  const [subjectName, setSubjectName] = useState(
    "Mathematics"
  );

  const [examDate, setExamDate] = useState("");

  const [paperTitle, setPaperTitle] = useState(
    "Class IX Mathematics Question Paper"
  );

  const [duration, setDuration] = useState(
    "1 Hour"
  );

  const [totalMarks, setTotalMarks] =
    useState(20);

  const [instructions, setInstructions] =
    useState(
      `1. All questions are compulsory.
2. Read all questions carefully.
3. Internal choices are provided where applicable.
4. Show all necessary calculations.`
    );

  /* =======================================================
     QUESTION DATA
  ======================================================= */

  const [allQuestions, setAllQuestions] =
    useState<Question[]>([]);

  const [paperQuestions, setPaperQuestions] =
    useState<Question[]>([]);

  const [activeQuestion, setActiveQuestion] =
    useState<Question | null>(null);

  /* =======================================================
     CREATE PAPER SELECTION
     
     IMPORTANT:
     Subject + chapters are NOT shown as filters here.
     They are taken from Create Paper.
  ======================================================= */

  const [selectedSubject, setSelectedSubject] =
    useState("");

  const [selectedChapters, setSelectedChapters] =
    useState<string[]>([]);

  /* =======================================================
     FILTERS
  ======================================================= */

  const [difficulty, setDifficulty] =
    useState("All");

  const [questionType, setQuestionType] =
    useState("All");

  const [questionSourceFilter, setQuestionSourceFilter] =
    useState("all");

  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);

  const questionsPerPage = 20;

  /* =======================================================
     OR TARGET
  ======================================================= */

  const [orTarget, setOrTarget] =
    useState<Question | null>(null);

  /* =======================================================
     TEMPLATE
  ======================================================= */

  const [template, setTemplate] =
    useState<any>({
      templateName: "Default Template",

      instituteName: "ABC Public School",

      schoolName: "ABC Public School",

      headerText: "Question Paper",

      headerColor: "#7a233b",

      headerTextColor: "#2f261f",

      headerBackgroundColor: "#ffffff",

      fontFamily: "Times New Roman",

      headingFont: 24,

      headerAlignment: "center",

      logo: "",

      logoPosition: "center",

      logoSize: 70,

      questionFont: 14,

      questionSpacing: 18,

      margin: 24,

      questionColor: "#2f261f",

      footer: "All the Best!",

      footerFontFamily: "Times New Roman",

      footerFontSize: 12,

      footerTextColor: "#6f6257",

      footerBackgroundColor: "#ffffff",

      footerAlignment: "center",

      spacing: "normal",

      showMarks: true,

      showPageNumbers: true,
    });

  /* =======================================================
     LOAD CREATE PAPER SELECTION
  ======================================================= */

  useEffect(() => {
    try {
      /*
       * Latest Create Paper storage keys
       */

      const savedBoard =
        localStorage.getItem("board") || "";

      const savedClass =
        localStorage.getItem("class") || "";

      const savedSubject =
        localStorage.getItem("subject") || "";

      const savedChapters =
        localStorage.getItem(
          "selectedChapters"
        );

      const savedPaperType =
        localStorage.getItem("paperType") || "";

      /*
       * Subject
       */

      if (savedSubject) {
        setSelectedSubject(savedSubject);
        setSubjectName(savedSubject);
      }

      /*
       * Class
       */

      if (savedClass) {
        setClassName(savedClass);
      }

      /*
       * Assignment / Test
       */

      if (savedPaperType) {
        setExamName(savedPaperType);
      }

      /*
       * Chapters
       */

      if (savedChapters) {
        try {
          const parsed =
            JSON.parse(savedChapters);

          if (Array.isArray(parsed)) {
            setSelectedChapters(
              parsed.map(String)
            );
          }
        } catch {
          setSelectedChapters([]);
        }
      }

      /*
       * Fallback for older Create Paper
       * storage format.
       */

      const paperSelection =
        localStorage.getItem(
          "paperSelection"
        );

      if (paperSelection) {
        try {
          const selection =
            JSON.parse(paperSelection);

          if (
            !savedSubject &&
            selection?.subject
          ) {
            setSelectedSubject(
              String(selection.subject)
            );

            setSubjectName(
              String(selection.subject)
            );
          }

          if (
            !savedClass &&
            selection?.class
          ) {
            setClassName(
              String(selection.class)
            );
          }

          if (
            (!savedChapters ||
              selectedChapters.length === 0) &&
            Array.isArray(
              selection?.chapters
            )
          ) {
            setSelectedChapters(
              selection.chapters.map(String)
            );
          }
        } catch {
          // Ignore invalid old selection.
        }
      }

      /*
       * Avoid unused warning for board while
       * still reading it from Create Paper.
       */

      void savedBoard;
    } catch (error) {
      console.error(
        "Failed to load Create Paper selection:",
        error
      );
    }
  }, []);

  /* =======================================================
     LOAD PAPER PRESET / DRAFT / EXISTING SELECTIONS
  ======================================================= */

  useEffect(() => {
    try {
      /*
       * -----------------------------------------------
       * PAPER PRESET
       * -----------------------------------------------
       */

      const preset = JSON.parse(
        localStorage.getItem(
          "paperPreset"
        ) || "null"
      );

      if (preset) {
        setSchoolName(
          preset.schoolName || ""
        );

        setExamName(
          preset.examName || ""
        );

        setClassName(
          preset.className || ""
        );

        /*
         * Do NOT use preset subject to create
         * the Question Bank filter.
         *
         * Subject comes from Create Paper.
         */

        if (preset.subjectName) {
          setSubjectName(
            preset.subjectName
          );
        }

        setExamDate(
          preset.examDate || ""
        );

        setDuration(
          preset.duration || "1 Hour"
        );

        setTotalMarks(
          preset.totalMarks || 20
        );
      }

      /*
       * -----------------------------------------------
       * GENERATED QUESTIONS
       * -----------------------------------------------
       */

      const generated =
        JSON.parse(
          localStorage.getItem(
            "generatedQuestions"
          ) || "null"
        );

      if (Array.isArray(generated)) {
        setPaperQuestions(generated);
      }

      /*
       * -----------------------------------------------
       * PAPER DRAFT
       * -----------------------------------------------
       */

      const draft =
        JSON.parse(
          localStorage.getItem(
            "paperDraft"
          ) || "null"
        );

      if (draft) {
        setSchoolName(
          draft.schoolName || ""
        );

        setExamName(
          draft.examName || ""
        );

        setClassName(
          draft.className || ""
        );

        if (draft.subjectName) {
          setSubjectName(
            draft.subjectName
          );
        }

        setExamDate(
          draft.examDate || ""
        );

        setPaperTitle(
          draft.paperTitle || ""
        );

        setDuration(
          draft.duration || "1 Hour"
        );

        setTotalMarks(
          draft.totalMarks || 20
        );

        setInstructions(
          draft.instructions || ""
        );

        if (draft.template) {
          setTemplate(
            draft.template
          );
        }

        if (
          Array.isArray(
            draft.paperQuestions
          )
        ) {
          setPaperQuestions(
            draft.paperQuestions
          );
        }
      }

      /*
       * -----------------------------------------------
       * QUESTION BANK SELECTION
       * -----------------------------------------------
       */

      const bankSelection =
        JSON.parse(
          localStorage.getItem(
            "questionBankSelection"
          ) || "null"
        );

      if (
        Array.isArray(bankSelection)
      ) {
        setPaperQuestions(
          (previous) => {
            const existingIds =
              new Set(
                previous.map(
                  (q) => q.id
                )
              );

            const newQuestions =
              bankSelection.filter(
                (q: Question) =>
                  !existingIds.has(
                    q.id
                  )
              );

            return [
              ...previous,
              ...newQuestions,
            ];
          }
        );

        localStorage.removeItem(
          "questionBankSelection"
        );
      }
    } catch (error) {
      console.error(
        "Failed to load paper data:",
        error
      );
    }
  }, []);

  /* =======================================================
     LOAD REAL QUESTION BANK
     
     Subject + chapters are filtered HERE,
     not displayed as builder controls.
  ======================================================= */

  useEffect(() => {
    try {
      const questions =
        getQuestions() as Question[];

      /*
       * Read subject directly again here so
       * filtering happens after the localStorage
       * values are available.
       */

      const savedSubject =
        localStorage.getItem("subject") ||
        "";

      const savedChapters =
        JSON.parse(
          localStorage.getItem(
            "selectedChapters"
          ) || "[]"
        );

      let result = questions;

      /*
       * SUBJECT
       */

      if (savedSubject) {
        result = result.filter(
          (question) =>
            normalizeText(
              (question as any)?.subject
            ) ===
            normalizeText(
              savedSubject
            )
        );
      }

      /*
       * CHAPTERS
       */

      if (
        Array.isArray(savedChapters) &&
        savedChapters.length > 0
      ) {
        const chapterSet =
          new Set(
            savedChapters.map(
              (chapter) =>
                normalizeText(chapter)
            )
          );

        result = result.filter(
          (question) =>
            chapterSet.has(
              normalizeText(
                getQuestionChapter(
                  question
                )
              )
            )
        );
      }

  setAllQuestions(shuffle(result));
    } catch (error) {
      console.error(
        "Failed to load questions:",
        error
      );

      setAllQuestions([]);
    }
  }, []);

  /* =======================================================
     LOAD SAVED TEMPLATE
  ======================================================= */

  useEffect(() => {
    try {
      const saved =
        localStorage.getItem(
          "paperTemplate"
        );

      if (!saved) {
        return;
      }

      const parsed =
        JSON.parse(saved);

      setTemplate(
        (current: any) => ({
          ...current,
          ...parsed,
        })
      );
    } catch (error) {
      console.error(
        "Failed to load template:",
        error
      );
    }
  }, []);

  /* =======================================================
     UPDATE SUBJECT DISPLAY FROM CREATE PAPER
  ======================================================= */

  useEffect(() => {
    if (selectedSubject) {
      setSubjectName(
        selectedSubject
      );
    }
  }, [selectedSubject]);

  /* =======================================================
     GET ALL IDS THAT ARE ALREADY IN THE PAPER
     
     IMPORTANT:
     This includes normal questions AND OR questions.
     Therefore OR questions also disappear from
     the Question Bank.
  ======================================================= */

  const selectedQuestionIds =
    useMemo(() => {
      const ids = new Set<string>();

      paperQuestions.forEach(
        (question) => {
          ids.add(question.id);

          const orQuestions =
            (question as any)
              ?.orQuestions;

          if (
            Array.isArray(orQuestions)
          ) {
            orQuestions.forEach(
              (orQuestion: Question) => {
                if (orQuestion?.id) {
                  ids.add(
                    orQuestion.id
                  );
                }
              }
            );
          }
        }
      );

      return ids;
    }, [paperQuestions]);

  /* =======================================================
     ADD QUESTION
  ======================================================= */

  function addQuestion(
    question: Question
  ) {
    setPaperQuestions(
      (previous) => {
        const exists =
          previous.some(
            (q) =>
              q.id === question.id
          );

        if (exists) {
          return previous;
        }

        return [
          ...previous,
          question,
        ];
      }
    );
  }

  /* =======================================================
     REMOVE QUESTION
  ======================================================= */

  function removeQuestion(
    id: string
  ) {
    setPaperQuestions(
      (previous) =>
        previous.filter(
          (q) => q.id !== id
        )
    );
  }

  /* =======================================================
     ADD OR QUESTION
  ======================================================= */

  function addORQuestion(
    parentId: string,
    orQuestion: Question
  ) {
    /*
     * Do not allow the same question
     * to become an OR question twice.
     */

    setPaperQuestions(
      (previous) =>
        previous.map(
          (question) => {
            if (
              question.id !==
              parentId
            ) {
              return question;
            }

            const existingOR =
              Array.isArray(
                (question as any)
                  ?.orQuestions
              )
                ? (question as any)
                    .orQuestions
                : [];

            const alreadyExists =
              existingOR.some(
                (q: Question) =>
                  q.id ===
                  orQuestion.id
              );

            if (
              alreadyExists
            ) {
              return question;
            }

            return {
              ...question,

              orQuestions: [
                ...existingOR,
                orQuestion,
              ],
            };
          }
        )
    );
  }

  /* =======================================================
     DRAG START
  ======================================================= */

  function handleDragStart(
    event: DragStartEvent
  ) {
    const question =
      event.active?.data?.current
        ?.question as
        | Question
        | undefined;

    if (question) {
      setActiveQuestion(
        question
      );
    }
  }

  /* =======================================================
     DRAG END
  ======================================================= */

  function handleDragEnd(
    event: DragEndEvent
  ) {
    setActiveQuestion(null);

    const {
      active,
      over,
    } = event;

    if (!over) {
      return;
    }

    const draggedQuestion =
      active?.data?.current
        ?.question as
        | Question
        | undefined;

    if (!draggedQuestion) {
      return;
    }

    /* =====================================================
       OR MODE
    ===================================================== */

    if (orTarget) {
      /*
       * Don't add a question as OR to itself.
       */

      if (
        orTarget.id !==
        draggedQuestion.id
      ) {
        addORQuestion(
          orTarget.id,
          draggedQuestion
        );
      }

      setOrTarget(null);

      return;
    }

    /* =====================================================
       ADD QUESTION TO PAPER
    ===================================================== */

    const overId =
      String(over.id);

    const droppedOnPaper =
      overId ===
        "paper-drop-zone" ||
      paperQuestions.some(
        (question) =>
          question.id ===
          overId
      );

    if (droppedOnPaper) {
      addQuestion(
        draggedQuestion
      );

      return;
    }

    /* =====================================================
       REORDER QUESTIONS
    ===================================================== */

    const oldIndex =
      paperQuestions.findIndex(
        (question) =>
          question.id ===
          active.id
      );

    const newIndex =
      paperQuestions.findIndex(
        (question) =>
          question.id ===
          over.id
      );

    if (
      oldIndex !== -1 &&
      newIndex !== -1 &&
      oldIndex !== newIndex
    ) {
      setPaperQuestions(
        (items) =>
          arrayMove(
            items,
            oldIndex,
            newIndex
          )
      );
    }
  }

  /* =======================================================
     QUESTION TYPES
  ======================================================= */

  const questionTypes =
    useMemo(() => {
      const unique =
        new Set<string>();

      allQuestions.forEach(
        (question) => {
          const type =
            getQuestionType(
              question
            );

          if (type) {
            unique.add(type);
          }
        }
      );

      return [
        "All",
        ...Array.from(
          unique
        ).sort(),
      ];
    }, [allQuestions]);

  /* =======================================================
     DIFFICULTIES
  ======================================================= */

  const difficulties = [
    "All",
    "Easy",
    "Medium",
    "Hard",
  ];

  /* =======================================================
     FILTER QUESTIONS
     
     IMPORTANT:
     Selected questions are removed here.
  ======================================================= */

  const filteredQuestions =
    useMemo(() => {
      const searchValue =
        normalizeText(search);

      return allQuestions.filter(
        (question) => {
          /*
           * REMOVE QUESTIONS ALREADY
           * IN THE PAPER
           */

          if (
            selectedQuestionIds.has(
              question.id
            )
          ) {
            return false;
          }

          /*
           * DIFFICULTY
           */

          if (
            difficulty !== "All"
          ) {
            const actualDifficulty =
              normalizeText(
                getQuestionDifficulty(
                  question
                )
              );

            if (
              actualDifficulty !==
              normalizeText(
                difficulty
              )
            ) {
              return false;
            }
          }

          /*
           * QUESTION TYPE
           */

          if (
            questionType !== "All"
          ) {
            const actualType =
              normalizeText(
                getQuestionType(
                  question
                )
              );

            if (
              actualType !==
              normalizeText(
                questionType
              )
            ) {
              return false;
            }
          }

          /*
           * PYQ FILTER
           */

          if (
            questionSourceFilter ===
            "pyq"
          ) {
            if (
              !isPYQ(question)
            ) {
              return false;
            }
          }

          /*
           * SEARCH
           */

          if (searchValue) {
            const stem =
              normalizeText(
                (question as any)
                  ?.stem
              );

            const chapter =
              normalizeText(
                getQuestionChapter(
                  question
                )
              );

            const subject =
              normalizeText(
                (question as any)
                  ?.subject
              );

            if (
              !`${stem} ${chapter} ${subject}`
                .includes(
                  searchValue
                )
            ) {
              return false;
            }
          }

          return true;
        }
      );
    }, [
      allQuestions,
      selectedQuestionIds,
      difficulty,
      questionType,
      questionSourceFilter,
      search,
    ]);

  /* =======================================================
     PAGINATION
  ======================================================= */

  const totalPages =
    Math.max(
      1,
      Math.ceil(
        filteredQuestions.length /
          questionsPerPage
      )
    );

  const safePage =
    Math.min(
      page,
      totalPages
    );

  const startIndex =
    (safePage - 1) *
    questionsPerPage;

  const currentQuestions =
    filteredQuestions.slice(
      startIndex,
      startIndex +
        questionsPerPage
    );

  useEffect(() => {
    if (
      page > totalPages
    ) {
      setPage(totalPages);
    }
  }, [
    page,
    totalPages,
  ]);
  const uniqueChapters = useMemo(() => {
  const unique = new Set<string>();

  filteredQuestions.forEach((question: any) => {
    const chapterTitle =
      question?.chapter?.title ??
      question?.chapter_name ??
      question?.chapter;

    if (chapterTitle) {
      unique.add(String(chapterTitle));
    }
  });

  return Array.from(unique).sort((a, b) =>
    a.localeCompare(b)
  );
}, [filteredQuestions]);

  /* =======================================================
     CLICK QUESTION
     
     Normal click = add to paper.
     
     If OR mode is active:
     click = add as OR question.
  ======================================================= */

  function handleQuestionClick(
    question: Question
  ) {
    if (orTarget) {
      if (
        orTarget.id !==
        question.id
      ) {
        addORQuestion(
          orTarget.id,
          question
        );
      }

      setOrTarget(null);

      return;
    }

    addQuestion(question);
  }

  /* =======================================================
     RESET FILTERS
  ======================================================= */

  function resetFilters() {
    setDifficulty("All");
    setQuestionType("All");
    setQuestionSourceFilter("all");
    setSearch("");
    setPage(1);
  }

  /* =======================================================
     SAVE PRESET
  ======================================================= */

  function savePreset() {
    localStorage.setItem(
      "paperPreset",
      JSON.stringify({
        schoolName,
        examName,
        className,
        subjectName,
        examDate,
        duration,
        totalMarks,
      })
    );

    alert("Preset Saved");
  }

  /* =======================================================
     GENERATE PREVIEW
  ======================================================= */

  async function generatePreview() {
    const paper = {
      id: Date.now(),

      schoolName,

      examName,

      className,

      subjectName,

      examDate,

      title: paperTitle,

      instructions,

      time: duration,

      duration,

      totalMarks,

      createdAt:
        new Date().toLocaleString(),

      template,

      questions:
        paperQuestions,
    };

    localStorage.setItem(
      "paperData",
      JSON.stringify(paper)
    );

    const saved =
      JSON.parse(
        localStorage.getItem(
          "savedPapers"
        ) || "[]"
      );
    // Save a shared copy for the Admin/Head
    try {
      const username =
        localStorage.getItem("username") ||
        "Unknown User";

      const instituteCode =
        localStorage.getItem("instituteCode") ||
        "Unknown Institute";

      await fetch("/api/papers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: String(paper.id),
          title: paper.title || "Untitled Paper",
          createdBy: username,
          instituteCode,
          paperData: paper,
        }),
      });
    } catch (error) {
      console.error(
        "Could not save shared paper:",
        error
      );
    }
    saved.unshift(paper);

    localStorage.setItem(
      "savedPapers",
      JSON.stringify(saved)
    );

    window.location.href =
      "/builders/preview";
  }

  /* =======================================================
     PAPER CANVAS PROPS
  ======================================================= */

  const paperCanvasProps = {
    questions:
      paperQuestions,

    removeQuestion,

    setOrTarget,

    orTarget,

    schoolName,

    examName,

    className,

    subjectName,

    examDate,

    duration,

    totalMarks,

    instructions,

    template,
  };

  function saveDraft() {
    localStorage.setItem(
      "paperDraft",
      JSON.stringify({
        schoolName,
        examName,
        className,
        subjectName,
        examDate,
        paperTitle,
        duration,
        totalMarks,
        instructions,
        template,
        paperQuestions,
      })
    );

    alert("Draft Saved");
  }

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <DndContext
      collisionDetection={
        closestCenter
      }
      onDragStart={
        handleDragStart
      }
      onDragEnd={
        handleDragEnd
      }
    >
      <DashboardLayout>
        <div className="p-6">

          {/* =================================================
              HEADER
          ================================================= */}

          <div className="mb-6">
            <h1 className="text-3xl font-bold text-[var(--color-text)]">
              Paper Builder
            </h1>

            <p className="text-[var(--color-text-muted)] mt-2">
              Create your paper by
              clicking or dragging
              questions.
            </p>

            {/* CREATE PAPER SELECTION */}
            <div className="flex flex-wrap gap-2 mt-4">

              {selectedSubject && (
                <span className="px-3 py-1 rounded-full bg-[var(--color-brand)] text-white text-xs font-semibold">
                  Subject:{" "}
                  {selectedSubject}
                </span>
              )}

              {selectedChapters.length >
                0 && (
                <span className="px-3 py-1 rounded-full bg-gray-100 text-xs font-semibold">
                  {
                    selectedChapters.length
                  }{" "}
                  chapter
                  {selectedChapters.length ===
                  1
                    ? ""
                    : "s"}{" "}
                  selected
                </span>
              )}

            </div>
          </div>

          {/* =================================================
              BUILDER GRID
          ================================================= */}

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

            {/* =================================================
                QUESTION BANK
            ================================================= */}

            <div className="border border-[var(--color-border)] rounded-xl p-5 bg-white">

              <div className="flex items-start justify-between gap-4 mb-5">

                <div>
                  <h2 className="text-xl font-semibold text-[var(--color-text)]">
                    Question Bank
                  </h2>

                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    Questions from the
                    subject and chapters
                    selected in Create
                    Paper.
                  </p>
                </div>

                <div className="text-sm text-[var(--color-text-muted)] whitespace-nowrap">
                  {
                    filteredQuestions.length
                  }{" "}
                  questions
                </div>

              </div>

              {/* =================================================
                  FILTERS
              ================================================= */}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">

                {/* PYQ */}

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">
                    Source
                  </label>

                  <select
                    className="border border-[var(--color-border)] rounded-lg p-2.5 w-full bg-white"
                    value={
                      questionSourceFilter
                    }
                    onChange={(e) => {
                      setQuestionSourceFilter(
                        e.target.value
                      );
                      setPage(1);
                    }}
                  >
                    <option value="all">
                      All Sources
                    </option>

                    <option value="pyq">
                      PYQ Only
                    </option>
                  </select>
                </div>

                {/* DIFFICULTY */}

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">
                    Difficulty
                  </label>

                  <select
                    className="border border-[var(--color-border)] rounded-lg p-2.5 w-full bg-white"
                    value={
                      difficulty
                    }
                    onChange={(e) => {
                      setDifficulty(
                        e.target.value
                      );
                      setPage(1);
                    }}
                  >
                    {difficulties.map(
                      (item) => (
                        <option
                          key={item}
                          value={item}
                        >
                          {item ===
                          "All"
                            ? "All Difficulties"
                            : item}
                        </option>
                      )
                    )}
                  </select>
                </div>

                {/* QUESTION TYPE */}

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">
                    Question Type
                  </label>

                  <select
                    className="border border-[var(--color-border)] rounded-lg p-2.5 w-full bg-white"
                    value={
                      questionType
                    }
                    onChange={(e) => {
                      setQuestionType(
                        e.target.value
                      );
                      setPage(1);
                    }}
                  >
                    {questionTypes.map(
                      (item) => (
                        <option
                          key={item}
                          value={item}
                        >
                          {item ===
                          "All"
                            ? "All Types"
                            : item}
                        </option>
                      )
                    )}
                  </select>
                </div>

                {/* SEARCH */}

                <div>
                  <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">
                    Search
                  </label>

                  <input
                    className="border border-[var(--color-border)] rounded-lg p-2.5 w-full bg-white"
                    placeholder="Search questions..."
                    value={search}
                    onChange={(e) => {
                      setSearch(
                        e.target.value
                      );
                      setPage(1);
                    }}
                  />
                </div>

              </div>

              {/* RESET */}

              <button
                type="button"
                onClick={
                  resetFilters
                }
                className="text-sm font-semibold text-[var(--color-brand)] hover:underline mb-5"
              >
                Reset Filters
              </button>

              {/* =================================================
                  QUESTION LIST
              ================================================= */}

              <div className="space-y-4">

                {currentQuestions.length ===
                0 ? (
                  <div className="border border-dashed rounded-xl p-8 text-center">

                    <p className="font-medium">
                      No questions found.
                    </p>

                    <p className="text-sm text-[var(--color-text-muted)] mt-1">
                      Try changing the
                      difficulty, source,
                      type, or search.
                    </p>

                  </div>
                ) : (
                  currentQuestions.map(
                    (question) => (
                      <div
                        key={
                          question.id
                        }
                        onClick={() =>
                          handleQuestionClick(
                            question
                          )
                        }
                        className="cursor-pointer"
                      >

                        {/* =================================================
                            QUESTION TAGS
                        ================================================= */}

                        <div className="flex flex-wrap gap-2 mb-2">

                          {/* DIFFICULTY */}

                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                              normalizeText(
                                getQuestionDifficulty(
                                  question
                                )
                              ) ===
                              "easy"
                                ? "bg-green-50 text-green-700 border-green-200"
                                : normalizeText(
                                    getQuestionDifficulty(
                                      question
                                    )
                                  ) ===
                                  "medium"
                                ? "bg-yellow-50 text-yellow-700 border-yellow-200"
                                : normalizeText(
                                    getQuestionDifficulty(
                                      question
                                    )
                                  ) ===
                                  "hard"
                                ? "bg-red-50 text-red-700 border-red-200"
                                : "bg-gray-50 text-gray-600 border-gray-200"
                            }`}
                          >
                            {getQuestionDifficulty(
                              question
                            )}
                          </span>

                          {/* PYQ */}

                          {isPYQ(
                            question
                          ) && (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              PYQ
                            </span>
                          )}

                        </div>

                        {/* QUESTION */}

                        <QuestionCard
                          question={
                            question
                          }
                        />

                      </div>
                    )
                  )
                )}

              </div>

              {/* =================================================
                  PAGINATION
              ================================================= */}

              <div className="flex justify-between items-center mt-6 gap-4">

                <button
                  type="button"
                  disabled={
                    safePage === 1
                  }
                  onClick={(e) => {
                    e.stopPropagation();

                    setPage(
                      (previous) =>
                        Math.max(
                          1,
                          previous -
                            1
                        )
                    );
                  }}
                  className="border border-[var(--color-border)] px-4 py-2 rounded-lg disabled:opacity-40"
                >
                  Previous
                </button>

                <p className="text-sm text-[var(--color-text-muted)]">
                  Page{" "}
                  {safePage} of{" "}
                  {totalPages}
                </p>

                <button
                  type="button"
                  disabled={
                    safePage ===
                    totalPages
                  }
                  onClick={(e) => {
                    e.stopPropagation();

                    setPage(
                      (previous) =>
                        Math.min(
                          totalPages,
                          previous +
                            1
                        )
                    );
                  }}
                  className="bg-[var(--color-brand)] text-white px-4 py-2 rounded-lg disabled:opacity-40"
                >
                  Next
                </button>

              </div>

            </div>

            {/* =================================================
                YOUR PAPER
            ================================================= */}

            <div className="border border-[var(--color-border)] rounded-xl p-5 bg-white">

              <h2 className="text-xl font-semibold mb-5">
                Your Paper
              </h2>

              {/* =================================================
                  PAPER DETAILS
              ================================================= */}

              <div className="space-y-3 mb-5">

                <input
                  className="border border-[var(--color-border)] rounded-lg p-2.5 w-full"
                  placeholder="Institute Name"
                  value={
                    schoolName
                  }
                  onChange={(e) =>
                    setSchoolName(
                      e.target.value
                    )
                  }
                />

                <input
                  className="border border-[var(--color-border)] rounded-lg p-2.5 w-full"
                  placeholder="Exam Name"
                  value={
                    examName
                  }
                  onChange={(e) =>
                    setExamName(
                      e.target.value
                    )
                  }
                />

                <input
                  className="border border-[var(--color-border)] rounded-lg p-2.5 w-full"
                  placeholder="Class"
                  value={
                    className
                  }
                  onChange={(e) =>
                    setClassName(
                      e.target.value
                    )
                  }
                />

                <input
                  className="border border-[var(--color-border)] rounded-lg p-2.5 w-full bg-gray-50"
                  placeholder="Subject"
                  value={
                    subjectName
                  }
                  readOnly
                />

                <input
                  type="date"
                  className="border border-[var(--color-border)] rounded-lg p-2.5 w-full"
                  value={
                    examDate
                  }
                  onChange={(e) =>
                    setExamDate(
                      e.target.value
                    )
                  }
                />

                <input
                  className="border border-[var(--color-border)] rounded-lg p-2.5 w-full"
                  placeholder="Paper Title"
                  value={
                    paperTitle
                  }
                  onChange={(e) =>
                    setPaperTitle(
                      e.target.value
                    )
                  }
                />

                <input
                  className="border border-[var(--color-border)] rounded-lg p-2.5 w-full"
                  placeholder="Duration"
                  value={
                    duration
                  }
                  onChange={(e) =>
                    setDuration(
                      e.target.value
                    )
                  }
                />

                <input
                  type="number"
                  className="border border-[var(--color-border)] rounded-lg p-2.5 w-full"
                  placeholder="Total Marks"
                  value={
                    totalMarks
                  }
                  onChange={(e) =>
                    setTotalMarks(
                      Number(
                        e.target.value
                      )
                    )
                  }
                />

                <textarea
                  className="border border-[var(--color-border)] rounded-lg p-2.5 w-full h-32"
                  placeholder="Instructions"
                  value={
                    instructions
                  }
                  onChange={(e) =>
                    setInstructions(
                      e.target.value
                    )
                  }
                />

              </div>

              {/* =================================================
                  PAPER CANVAS
              ================================================= */}

              <div id="paper-drop-zone">

                <PaperCanvas
                  {...paperCanvasProps}
                />

              </div>

              {/* =================================================
                  ACTIONS
              ================================================= */}

              <div className="mt-5">

                <button
                  type="button"
                  className="border border-[var(--color-brand)] text-[var(--color-brand)] px-4 py-2 rounded-lg"
                  onClick={
                    savePreset
                  }
                >
                  Save Preset
                </button>

                <button
                  type="button"
                  className="w-full bg-[var(--color-brand)] text-white py-3 rounded-lg mt-4"
                  onClick={
                    generatePreview
                  }
                >
                  Generate Preview
                </button>
<button
  onClick={saveDraft}
  className="bg-yellow-500 text-white px-4 py-2 rounded-lg w-full mt-3"
>
  💾 Save Draft
</button>
              </div>

            </div>

          </div>

        </div>
      </DashboardLayout>

      {/* =====================================================
          DRAG OVERLAY
      ===================================================== */}

      <DragOverlay>
        {activeQuestion ? (
          <div className="w-[500px]">

            <QuestionCard
              question={
                activeQuestion
              }
            />

          </div>
        ) : null}
      </DragOverlay>

    </DndContext>
  );
}