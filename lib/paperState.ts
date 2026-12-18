"use client";

import type { Question } from "@/types/question";

export const PAPER_STATE_KEY = "paperState";

const WORKING_KEYS = [
  PAPER_STATE_KEY,
  "paperDraft",
  "paperDraftId",
  "paperId",
  "builderRecovery",
  "questionBankSelection",
  "generatedQuestions",
  "startNewPaper",
  "selectedChapters",
  "board",
  "class",
  "subject",
  "subjectName",
  "className",
  "testName",
  "mode",
  "generationRules",
  "totalMarks",
  "paperType",
  "examGroup",
  "schoolName",
  "institute_name",
  "examName",
  "examDate",
  "duration",
  "instructions",
  "template",
  "paperTitle",
];

export type GenerationRule = { count: number; marks: number };

export type PaperState = {
  version: 1;
  id?: string;
  draftId?: string;
  title: string;
  paperTitle?: string;
  testName?: string;
  examName?: string;
  board: string;
  class: string;
  className?: string;
  subject: string;
  subjectName?: string;
  paperType: string;
  examGroup: string;
  mode: "manual" | "auto";
  generationRules: GenerationRule[];
  totalMarks: number;
  chapters: string[];
  selectedChapters?: string[];
  questions: Question[];
  schoolName?: string;
  examDate?: string;
  duration?: string;
  instructions: string;
  template?: Record<string, unknown>;
  updatedAt?: string;
  [key: string]: unknown;
};

function text(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : value === undefined || value === null
      ? ""
      : String(value).trim();
}

function finite(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function fallbackId(value: string, index: number): string {
  let hash = 0;
  for (let position = 0; position < value.length; position += 1) {
    hash = (hash * 31 + value.charCodeAt(position)) >>> 0;
  }
  return `local-${hash.toString(36)}-${index}`;
}

function normalizeQuestion(
  value: unknown,
  index: number,
  depth = 0
): Question | null {
  if (!value || typeof value !== "object") return null;

  const source = value as Record<string, unknown>;
  const stem = text(source.stem ?? source.question ?? source.text);
  if (!stem) return null;

  const id = text(source.id) || fallbackId(stem, index);
  const marks = finite(source.marks ?? source.mark, 1);
  const chapterSource = source.chapter;

  const chapter =
    chapterSource && typeof chapterSource === "object"
      ? {
          number: finite(
            (chapterSource as Record<string, unknown>).number,
            0
          ),
          title: text(
            (chapterSource as Record<string, unknown>).title ??
              (chapterSource as Record<string, unknown>).name
          ),
          source_alias: text(
            (chapterSource as Record<string, unknown>).source_alias
          ),
        }
      : {
          number: 0,
          title: text(chapterSource),
          source_alias: "",
        };

  const options = Array.isArray(source.options)
    ? source.options
        .map((option, optionIndex) => {
          if (typeof option === "string") {
            return {
              id: String.fromCharCode(65 + optionIndex),
              text: text(option),
            };
          }

          const record =
            option && typeof option === "object"
              ? (option as Record<string, unknown>)
              : {};

          return {
            id: text(record.id) || String.fromCharCode(65 + optionIndex),
            text: text(record.text ?? record.value),
          };
        })
        .filter((option) => option.text.length > 0)
    : [];

  const assets = Array.isArray(source.assets)
    ? source.assets
        .map((asset) => {
          const record =
            asset && typeof asset === "object"
              ? (asset as Record<string, unknown>)
              : {};
          const path = text(record.path ?? record.url ?? record.src);

          if (!path) return null;

          return {
            path,
            rendering: text(record.rendering) || undefined,
            required: Boolean(record.required),
            sha256: text(record.sha256) || undefined,
          };
        })
        .filter((asset): asset is NonNullable<typeof asset> => asset !== null)
    : [];

  const orQuestions =
    depth < 3 && Array.isArray(source.orQuestions)
      ? source.orQuestions
          .map((alternative, alternativeIndex) =>
            normalizeQuestion(
              alternative,
              alternativeIndex,
              depth + 1
            )
          )
          .filter((alternative): alternative is Question => alternative !== null)
      : [];

  const answerSource =
    source.answer && typeof source.answer === "object"
      ? (source.answer as Record<string, unknown>)
      : null;

  return {
    id,
    subject: text(source.subject),
    chapter,
    stem,
    difficulty: source.difficulty ? text(source.difficulty) : null,
    options,
    assets: assets.length > 0 ? assets : undefined,
    orQuestions,
    isAlternative: Boolean(source.isAlternative),
    question_number: finite(source.question_number, 0) || undefined,
    type: text(source.type ?? source.question_type),
    marks,
    mark: marks,
    section: text(source.section),
    source_type: text(source.source_type ?? source.source),
    question_type: text(source.question_type ?? source.type),
    pyq_year:
      typeof source.pyq_year === "number" || typeof source.pyq_year === "string"
        ? source.pyq_year
        : null,
    pyq_exam: text(source.pyq_exam),
    answer: answerSource
      ? {
          option_id: text(answerSource.option_id),
          text: text(answerSource.text),
          explanation: text(answerSource.explanation),
        }
      : undefined,
  };
}

function normalizeQuestions(value: unknown): Question[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const normalized: Question[] = [];

  value.forEach((item, index) => {
    const question = normalizeQuestion(item, index);
    if (!question || seen.has(question.id)) return;
    seen.add(question.id);
    normalized.push(question);
  });

  return normalized;
}

function normalizeRules(value: unknown): GenerationRule[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((rule) => {
      const record =
        rule && typeof rule === "object"
          ? (rule as Record<string, unknown>)
          : {};
      return {
        count: Math.max(1, Math.trunc(finite(record.count, 1))),
        marks: Math.max(1, Math.trunc(finite(record.marks, 1))),
      };
    })
    .filter((rule) => Number.isFinite(rule.count) && Number.isFinite(rule.marks));
}

function readJson(key: string): Record<string, unknown> | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function readStoredList(key: string): unknown[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStoredText(key: string): string {
  if (typeof window === "undefined") return "";

  try {
    return window.localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

export function emptyPaperState(): PaperState {
  return {
    version: 1,
    title: "Untitled paper",
    board: "",
    class: "",
    subject: "",
    paperType: "Class Test",
    examGroup: "Internal",
    mode: "manual",
    generationRules: [],
    totalMarks: 0,
    chapters: [],
    questions: [],
    instructions:
      "All questions are compulsory.\nRead all questions carefully.\nShow all necessary calculations.",
    template: {
      templateName: "Default Template",
      schoolName: "",
      headerColor: "#7a233b",
      headerTextColor: "#2f261f",
      headerBackgroundColor: "#ffffff",
      fontFamily: "Times New Roman",
      questionFont: 14,
      questionSpacing: 18,
      footer: "All the Best!",
      showMarks: true,
      showPageNumbers: true,
    },
  };
}

export function normalizePaperState(value: unknown): PaperState {
  const source =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  const template =
    source.template && typeof source.template === "object"
      ? (source.template as Record<string, unknown>)
      : emptyPaperState().template;
  const chapters = Array.isArray(source.chapters)
    ? source.chapters
    : Array.isArray(source.selectedChapters)
      ? source.selectedChapters
      : [];
  const rules = normalizeRules(source.generationRules);
  const calculatedRulesMarks = rules.reduce(
    (sum, rule) => sum + rule.count * rule.marks,
    0
  );
  const questions = normalizeQuestions(
    source.questions ??
      source.selectedQuestions ??
      source.paperQuestions ??
      source.generatedQuestions
  );
  const title =
    text(source.title ?? source.testName ?? source.examName ?? source.paperTitle) ||
    "Untitled paper";
  const board = text(source.board ?? source.curriculum);
  const classValue = text(source.class ?? source.className);
  const subject = text(source.subject);
  const mode = source.mode === "auto" ? "auto" : "manual";

  return {
    version: 1,
    id: text(source.id ?? source.paperId) || undefined,
    draftId: text(source.draftId) || undefined,
    title,
    paperTitle: text(source.paperTitle) || title,
    testName: text(source.testName) || title,
    examName: text(source.examName) || title,
    board,
    class: classValue,
    className: text(source.className) || classValue,
    subject,
    subjectName: text(source.subjectName) || subject,
    paperType: text(source.paperType) || "Class Test",
    examGroup: text(source.examGroup) || "Internal",
    mode,
    generationRules: rules,
    totalMarks: finite(
      source.totalMarks,
      calculatedRulesMarks ||
        questions.reduce((sum, question) => sum + finite(question.marks, 0), 0)
    ),
    chapters: [
      ...new Set(
        chapters
          .map((chapter) => text(chapter))
          .filter((chapter) => chapter.length > 0)
      ),
    ],
    questions,
    schoolName: text(source.schoolName ?? source.instituteName),
    examDate: text(source.examDate),
    duration: text(source.duration),
    instructions: text(source.instructions) || emptyPaperState().instructions,
    template: template || emptyPaperState().template,
    updatedAt: text(source.updatedAt) || undefined,
  };
}

export function readPaperState(): PaperState {
  const canonical = readJson(PAPER_STATE_KEY);
  if (canonical) return normalizePaperState(canonical);

  const savedPaper = readJson("paperData") || {};
  const recovery = readJson("builderRecovery") || {};
  const draft = readJson("paperDraft") || {};
  const generated = readStoredList("generatedQuestions");

  return normalizePaperState({
    ...savedPaper,
    ...recovery,
    ...draft,
    id: draft.id ?? savedPaper.id ?? recovery.id,
    draftId: readStoredText("paperDraftId"),
    board: readStoredText("board") || draft.board || savedPaper.board,
    class: readStoredText("class") || draft.class || savedPaper.class,
    subject: readStoredText("subject") || draft.subject || savedPaper.subject,
    chapters: readStoredList("selectedChapters"),
    mode: readStoredText("mode"),
    generationRules: readStoredList("generationRules"),
    totalMarks: readStoredText("totalMarks"),
    paperType: readStoredText("paperType"),
    examGroup: readStoredText("examGroup"),
    testName: readStoredText("testName"),
    schoolName:
      readStoredText("schoolName") ||
      readStoredText("institute_name") ||
      draft.schoolName,
    examName: readStoredText("examName") || draft.examName,
    questions:
      (Array.isArray(draft.questions) && draft.questions.length > 0
        ? draft.questions
        : Array.isArray(recovery.questions) && recovery.questions.length > 0
          ? recovery.questions
          : Array.isArray(savedPaper.questions) && savedPaper.questions.length > 0
            ? savedPaper.questions
            : generated),
  });
}

export function toPaperData(state: PaperState): Record<string, unknown> {
  const normalized = normalizePaperState(state);

  return {
    id: normalized.id,
    draftId: normalized.draftId,
    title: normalized.title,
    paperTitle: normalized.title,
    testName: normalized.testName,
    examName: normalized.examName,
    board: normalized.board,
    class: normalized.class,
    className: normalized.className,
    subject: normalized.subject,
    subjectName: normalized.subjectName,
    paperType: normalized.paperType,
    examGroup: normalized.examGroup,
    mode: normalized.mode,
    generationRules: normalized.generationRules,
    totalMarks: normalized.totalMarks,
    chapters: normalized.chapters,
    questions: normalized.questions,
    schoolName: normalized.schoolName,
    examDate: normalized.examDate,
    duration: normalized.duration,
    instructions: normalized.instructions,
    template: normalized.template,
    updatedAt: normalized.updatedAt,
  };
}

export function writePaperState(value: PaperState): PaperState {
  const normalized = normalizePaperState(value);
  const payload: PaperState = {
    ...normalized,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window === "undefined") return payload;

  const paperData = toPaperData(payload);

  try {
    window.localStorage.setItem(PAPER_STATE_KEY, JSON.stringify(payload));
    window.localStorage.setItem("paperData", JSON.stringify(paperData));
    window.localStorage.setItem("paperDraft", JSON.stringify(paperData));
    window.localStorage.setItem("builderRecovery", JSON.stringify(payload));
    window.localStorage.setItem(
      "selectedChapters",
      JSON.stringify(payload.chapters)
    );
    window.localStorage.setItem("board", payload.board);
    window.localStorage.setItem("class", payload.class);
    window.localStorage.setItem("subject", payload.subject);
    window.localStorage.setItem("className", payload.className || payload.class);
    window.localStorage.setItem(
      "subjectName",
      payload.subjectName || payload.subject
    );
    window.localStorage.setItem("testName", payload.testName || "");
    window.localStorage.setItem("mode", payload.mode);
    window.localStorage.setItem(
      "generationRules",
      JSON.stringify(payload.generationRules)
    );
    window.localStorage.setItem("totalMarks", String(payload.totalMarks));
    window.localStorage.setItem("paperType", payload.paperType);
    window.localStorage.setItem("examGroup", payload.examGroup);
    window.localStorage.setItem("schoolName", payload.schoolName || "");
    window.localStorage.setItem("examName", payload.examName || "");
    window.localStorage.setItem("examDate", payload.examDate || "");
    window.localStorage.setItem("duration", payload.duration || "");
    window.localStorage.setItem("instructions", payload.instructions);
    window.localStorage.setItem("template", JSON.stringify(payload.template));

    if (payload.id) window.localStorage.setItem("paperId", payload.id);
    else window.localStorage.removeItem("paperId");

    if (payload.draftId) {
      window.localStorage.setItem("paperDraftId", payload.draftId);
    } else {
      window.localStorage.removeItem("paperDraftId");
    }
  } catch {
    return payload;
  }

  return payload;
}

export function clearWorkingPaperState(): void {
  if (typeof window === "undefined") return;

  try {
    for (const key of WORKING_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    return;
  }
}

export function replacePaperState(value: PaperState | Record<string, unknown>): PaperState {
  clearWorkingPaperState();
  return writePaperState(value as PaperState);
}
