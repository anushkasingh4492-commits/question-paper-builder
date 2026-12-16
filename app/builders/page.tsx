"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import DashboardLayout from "@/components/DashboardLayout";
import PaperCanvas from "@/components/builder/PaperCanvas";
import QuestionCard from "@/components/builder/QuestionCard";

import type { Question } from "@/types/question";

import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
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

function getField(question: Question, fields: string[]) {
  const q = question as any;
  for (const field of fields) {
    const value = q?.[field] ?? q?.metadata?.[field] ?? q?.question?.[field];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return "Not specified";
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
  const [saveMessage, setSaveMessage] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);
  const autosaveQueue = useRef<Promise<void>>(Promise.resolve());
  const autosaveSequence = useRef(0);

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

  const [questionBankFilter, setQuestionBankFilter] = useState("All");
  const [marksFilter, setMarksFilter] = useState("All");
  const [lengthFilter, setLengthFilter] = useState("All");
  const [previousPaperFilter, setPreviousPaperFilter] = useState("All");

  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);

  const questionsPerPage = 20;

  /* =======================================================
     OR TARGET
  ======================================================= */

  const [orTarget, setOrTarget] =
    useState<Question | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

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
      const savedTestName = localStorage.getItem("testName") || "";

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
      if (savedTestName) setPaperTitle(savedTestName);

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

      // A fresh auto-generated paper must not reuse an older draft ID.
      const isNewGeneratedPaper =
        localStorage.getItem("startNewPaper") === "true";
      const isReturningFromPreview =
        localStorage.getItem("builderReturnFromPreview") === "true";

      if (isNewGeneratedPaper) {
        localStorage.removeItem("startNewPaper");
        localStorage.removeItem("paperDraftId");
        localStorage.removeItem("paperDraft");
        localStorage.removeItem("builderRecovery");
        localStorage.removeItem("questionBankSelection");
      } else if (isReturningFromPreview) {
        // Preview is the latest edited snapshot when returning from it.
        const previewPaper = JSON.parse(localStorage.getItem("paperData") || "null");
        if (previewPaper) {
          setSchoolName(previewPaper.schoolName || "");
          setExamName(previewPaper.examName || "");
          setClassName(previewPaper.className || "");
          setSubjectName(previewPaper.subjectName || "");
          setExamDate(previewPaper.examDate || "");
          setPaperTitle(previewPaper.title || "");
          setDuration(previewPaper.duration || previewPaper.time || "1 Hour");
          setTotalMarks(previewPaper.targetMarks ?? previewPaper.totalMarks ?? 20);
          setInstructions(previewPaper.instructions || "");
          if (previewPaper.template) setTemplate(previewPaper.template);
          setPaperQuestions(Array.isArray(previewPaper.questions) ? previewPaper.questions : []);
        }
        localStorage.removeItem("builderReturnFromPreview");
      } else {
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

      const recovery = JSON.parse(localStorage.getItem("builderRecovery") || "null");
      if (recovery?.paperQuestions?.length && !draft) {
        setPaperQuestions(recovery.paperQuestions);
        setSchoolName(recovery.schoolName || schoolName);
        setExamName(recovery.examName || examName);
        setPaperTitle(recovery.paperTitle || paperTitle);
        setInstructions(recovery.instructions || instructions);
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
      }
    } catch (error) {
      console.error(
        "Failed to load paper data:",
        error
      );
    } finally {
      setIsHydrated(true);
    }
  }, []);

  /* =======================================================
     LOAD REAL QUESTION BANK
     
     Subject + chapters are filtered HERE,
     not displayed as builder controls.
  ======================================================= */

  useEffect(() => {
    const loadQuestions = async () => { try {
      const savedBoard = localStorage.getItem("board") || "";
      const params = new URLSearchParams({ board: savedBoard, class: localStorage.getItem("class") || "", subject: localStorage.getItem("subject") || "", chapters: (JSON.parse(localStorage.getItem("selectedChapters") || "[]") as string[]).join(","), pageSize: "100" });
      const response = await fetch(`/api/questions?${params}`);
      if (!response.ok) throw new Error("Unable to load questions");
      const payload = await response.json();
      const questions = (payload.questions || []) as Question[];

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
    } };
    void loadQuestions();
  }, []);

  useEffect(() => {
    const calculated = paperQuestions.reduce(
      (sum, question) =>
        sum +
        Math.max(
          0,
          Number((question as any).marks ?? (question as any).mark ?? 0)
        ),
      0
    );

    if (calculated > 0) {
      setTotalMarks(calculated);
    }
  }, [paperQuestions]);

  useEffect(() => {
    if (!isHydrated) return;

    const draftData = {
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
    };

    // Local recovery is updated synchronously, including an intentionally empty paper.
    try {
      const snapshot = JSON.stringify(draftData);
      localStorage.setItem("builderRecovery", snapshot);
      localStorage.setItem("paperDraft", snapshot);
    } catch (error) {
      console.error("LOCAL DRAFT RECOVERY FAILED:", error);
    }

    // Persist every change to the database. Serialize writes so an older
    // in-flight save can never finish after and overwrite a newer snapshot.
    const sequence = ++autosaveSequence.current;
    const timer = window.setTimeout(() => {
      autosaveQueue.current = autosaveQueue.current
        .catch(() => undefined)
        .then(async () => {
          if (sequence !== autosaveSequence.current) return;

          const response = await fetch("/api/drafts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: localStorage.getItem("paperDraftId") || undefined,
              title: paperTitle || examName || "Untitled draft",
              draftData,
            }),
          });
          const contentType = response.headers.get("content-type") || "";
          if (!contentType.includes("application/json")) {
            throw new Error("The server did not confirm the automatic draft save.");
          }
          const result = await response.json();
          if (!response.ok || !result.success || !result.id) {
            throw new Error(result.message || "Automatic draft save failed.");
          }
          localStorage.setItem("paperDraftId", result.id);
          setSaveMessage("All changes saved.");
        })
        .catch((error) => {
          console.error("AUTOSAVE FAILED:", error);
          setSaveMessage(error instanceof Error ? error.message : "Automatic save failed. Please check your connection.");
        });
    }, 650);

    return () => window.clearTimeout(timer);
  }, [isHydrated, paperQuestions, schoolName, examName, className, subjectName, examDate, paperTitle, duration, totalMarks, instructions, template]);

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

     Build this list from the actual normalized question data.
     The dataset contains more than just MCQ and Assertion-Reason
     (for example Short Answer, Long Answer, Case Study, Numerical,
     True/False with Reasons, etc.), so every real type is available
     in the Builder filter.
  ======================================================= */

  const questionTypes = useMemo(() => {
    const unique = new Set<string>();

    allQuestions.forEach((question) => {
      const type = getQuestionType(question).trim();
      if (type) unique.add(type);
    });

    return [
      "All",
      ...Array.from(unique).sort((a, b) =>
        a.localeCompare(b, undefined, {
          numeric: true,
          sensitivity: "base",
        })
      ),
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

  const filterOptions = useMemo(() => {
    const values = (fields: string[]) =>
      Array.from(
        new Set(
          allQuestions.map((question) => getField(question, fields))
        )
      )
        .filter((value) => value !== "Not specified")
        .sort((a, b) => a.localeCompare(b));

    return {
      questionBank: values(["question_bank", "questionBank", "bank"]),
      length: values(["length", "question_length"]),
      previousPaper: ["Previous year", "PYQ"].filter((value) =>
        allQuestions.some((question) => value === "PYQ" ? isPYQ(question) : Boolean((question as any)?.pyq_year))
      ),
      marks: Array.from(
        new Set(allQuestions.map((question) => Number((question as any)?.marks ?? (question as any)?.mark ?? 1)))
      )
        .filter((value) => Number.isFinite(value))
        .sort((a, b) => a - b)
        .map(String),
    };
  }, [allQuestions]);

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

          const questionBank = getField(question, ["question_bank", "questionBank", "bank"]);
          const length = getField(question, ["length", "question_length"]);
          const marks = String((question as any)?.marks ?? (question as any)?.mark ?? 1);

          if (questionBankFilter !== "All" && questionBank !== questionBankFilter) return false;
          if (marksFilter !== "All" && marks !== marksFilter) return false;
          if (lengthFilter !== "All" && length !== lengthFilter) return false;
          if (previousPaperFilter === "PYQ" && !isPYQ(question)) return false;
          if (previousPaperFilter === "Previous year" && !(isPYQ(question) || Boolean((question as any)?.pyq_year))) return false;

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
      questionBankFilter,
      marksFilter,
      lengthFilter,
      previousPaperFilter,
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
    setQuestionBankFilter("All");
    setMarksFilter("All");
    setLengthFilter("All");
    setPreviousPaperFilter("All");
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
    const draftSaved = await saveDraft();
    if (!draftSaved) {
      setSaveMessage("Preview was not opened because the latest draft could not be saved. Please try again.");
      return;
    }

    const calculatedMarks = paperQuestions.reduce((sum, question: any) => sum + Math.max(0, Number(question.marks ?? question.mark ?? 0)), 0);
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

      totalMarks: calculatedMarks,
      targetMarks: totalMarks,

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

      const response = await fetch("/api/papers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: String(paper.id), title: paper.title || "Untitled Paper", createdBy: username, instituteCode, paperData: paper }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "The paper could not be saved to the server.");
    } catch (error) {
      console.error("Could not save shared paper:", error);
      setSaveMessage(error instanceof Error ? error.message : "Paper could not be saved. Please try again.");
      return;
    }
    saved.unshift(paper);

    localStorage.setItem(
      "savedPapers",
      JSON.stringify(saved)
    );

    if (calculatedMarks !== Number(totalMarks)) setSaveMessage(`Paper saved. Note: the selected questions total ${calculatedMarks} marks, not the ${totalMarks}-mark target.`);
    else setSaveMessage("Paper saved successfully.");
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

async function saveDraft() {
  // Let any earlier autosave finish first; this explicit save then writes
  // the newest snapshot last before preview navigation.
  autosaveSequence.current += 1;
  await autosaveQueue.current.catch(() => undefined);

  const draftData = {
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
  };

  setSaveMessage("Saving draft…");

  try {
    const draftId =
      localStorage.getItem("paperDraftId") || undefined;

    const response = await fetch("/api/drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: draftId,
        title: paperTitle || examName || "Untitled draft",
        draftData,
      }),
    });

    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
      throw new Error(
        "The server did not return a valid response. Your draft was not confirmed as saved."
      );
    }

    const result = await response.json();

    if (!response.ok || !result.success || !result.id) {
      throw new Error(result.message || "Draft could not be saved.");
    }

    // Update browser recovery only after server confirmation.
    localStorage.setItem("paperDraft", JSON.stringify(draftData));
    localStorage.setItem("paperDraftId", result.id);

    setSaveMessage("Draft saved successfully.");
    return true;
  } catch (error) {
    console.error("DRAFT SAVE FAILED:", error);

    setSaveMessage(
      error instanceof Error
        ? error.message
        : "Draft could not be saved. Please try again."
    );
    return false;
  }
}


  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <DndContext
      sensors={sensors}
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
          {saveMessage && <p role="status" aria-live="polite" className={`mb-4 rounded-lg border px-4 py-3 text-sm ${saveMessage.toLowerCase().includes("could not") || saveMessage.toLowerCase().includes("unable") ? "border-red-200 bg-red-50 text-red-800" : "border-[#e6dbce] bg-[#fbf7f1] text-[#5f4b3f]"}`}>{saveMessage}</p>}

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
                    Suggested Questions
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

              <div className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 mb-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                  {[
                    ["Question Bank", questionBankFilter, setQuestionBankFilter, filterOptions.questionBank],
                    ["Marks", marksFilter, setMarksFilter, filterOptions.marks],
                    ["Length", lengthFilter, setLengthFilter, filterOptions.length],
                  ].map(([label, value, setter, options]) => (
                    <label key={label as string} className="block">
                      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                        {label as string}
                      </span>
                      <select
                        value={value as string}
                        onChange={(e) => {
                          (setter as (value: string) => void)(e.target.value);
                          setPage(1);
                        }}
                        className="w-full rounded-[8px] border border-[var(--color-border)] bg-white px-3 py-2.5 text-sm"
                      >
                        <option value="All">All</option>
                        {(options as string[]).map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}

                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                      Difficulty
                    </span>
                    <select
                      className="w-full rounded-[8px] border border-[var(--color-border)] bg-white px-3 py-2.5 text-sm"
                      value={difficulty}
                      onChange={(e) => { setDifficulty(e.target.value); setPage(1); }}
                    >
                      {difficulties.map((item) => (
                        <option key={item} value={item}>{item === "All" ? "All Difficulties" : item}</option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                      Question Type
                    </span>
                    <select
                      className="w-full rounded-[8px] border border-[var(--color-border)] bg-white px-3 py-2.5 text-sm"
                      value={questionType}
                      onChange={(e) => { setQuestionType(e.target.value); setPage(1); }}
                    >
                      {questionTypes.map((item) => (
                        <option key={item} value={item}>
                          {item === "All" ? "All Types" : item === "Assertion-Reason" ? "Assertion & Reasoning" : item}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                      Previous paper
                    </span>
                    <select
                      className="w-full rounded-[8px] border border-[var(--color-border)] bg-white px-3 py-2.5 text-sm"
                      value={previousPaperFilter}
                      onChange={(e) => { setPreviousPaperFilter(e.target.value); setPage(1); }}
                    >
                      <option value="All">All Papers</option>
                      {filterOptions.previousPaper.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  </label>

                  <label className="block sm:col-span-2 xl:col-span-2">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                      Search
                    </span>
                    <input
                      className="w-full rounded-[8px] border border-[var(--color-border)] bg-white px-3 py-2.5 text-sm"
                      placeholder="Search questions..."
                      value={search}
                      onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    />
                  </label>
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
                ADDED QUESTIONS / PAPER
            ================================================= */}

            <div className="rounded-[14px] border border-[var(--color-border)] bg-white p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-xl font-semibold">
                    Added Questions ({paperQuestions.length})
                  </h2>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    Drag questions to reorder them. Drop a suggested question anywhere on the paper.
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--color-paper-100)] px-3 py-1 text-xs font-semibold text-[var(--color-brand)]">
                  {totalMarks} marks
                </span>
              </div>

              <div className="mb-5 grid grid-cols-2 gap-3">
                {[
                  ["Institute", schoolName, setSchoolName],
                  ["Exam", examName, setExamName],
                  ["Class", className, setClassName],
                  ["Paper title", paperTitle, setPaperTitle],
                ].map(([label, value, setter]) => (
                  <label key={label as string} className="block">
                    <span className="mb-1 block text-xs font-semibold text-[var(--color-text-muted)]">
                      {label as string}
                    </span>
                    <input
                      className="w-full rounded-[8px] border border-[var(--color-border)] p-2.5 text-sm"
                      value={value as string}
                      onChange={(e) => (setter as (value: string) => void)(e.target.value)}
                    />
                  </label>
                ))}
              </div>

              <div className="mb-5 grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-[var(--color-text-muted)]">Date</span>
                  <input
                    type="date"
                    className="w-full rounded-[8px] border border-[var(--color-border)] p-2.5 text-sm"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-[var(--color-text-muted)]">Duration</span>
                  <input
                    className="w-full rounded-[8px] border border-[var(--color-border)] p-2.5 text-sm"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  />
                </label>
              </div>

              <label className="mb-5 block">
                <span className="mb-1 block text-xs font-semibold text-[var(--color-text-muted)]">Instructions</span>
                <textarea
                  className="h-24 w-full rounded-[8px] border border-[var(--color-border)] p-2.5 text-sm"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </label>

              <PaperCanvas {...paperCanvasProps} />

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  className="rounded-[8px] border border-[var(--color-brand)] px-4 py-2.5 text-sm font-semibold text-[var(--color-brand)]"
                  onClick={savePreset}
                >
                  Save preset
                </button>
                <button
                  type="button"
                  className="rounded-[8px] border border-[var(--color-border)] px-4 py-2.5 text-sm font-semibold"
                  onClick={saveDraft}
                >
                  Save draft
                </button>
                <button
                  type="button"
                  className="rounded-[8px] bg-[var(--color-brand)] px-4 py-2.5 text-sm font-semibold text-white"
                  onClick={generatePreview}
                >
                  Open preview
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
