"use client";

import React from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { Question } from "@/types/question";
import SortableQuestion from "./SortableQuestion";

interface Props {
  questions: Question[];
  removeQuestion: (id: string) => void;
  setOrTarget: React.Dispatch<React.SetStateAction<Question | null>>;
  orTarget: Question | null;
  template: any;
  schoolName: string;
  examName: string;
  paperTitle?: string;
  className: string;
  subjectName: string;
  examDate: string;
  duration: string;
  totalMarks: number;
  calculatedMarks?: number;
  instructions: string;
  readOnly?: boolean;
}

function questionMarks(question: Question): number {
  const q = question as any;
  const own = Math.max(0, Number(q?.marks ?? q?.mark ?? 0) || 0);
  const alternatives = Array.isArray(q?.orQuestions)
    ? q.orQuestions.map((item: any) =>
        Math.max(0, Number(item?.marks ?? item?.mark ?? 0) || 0)
      )
    : [];

  // An OR alternative is a choice, not an additional question.
  return Math.max(own, ...alternatives, 0);
}

function totalMarks(questions: Question[]): number {
  return questions.reduce(
    (sum, question) => sum + questionMarks(question),
    0
  );
}

function cleanInstructions(value: string): string[] {
  return String(value ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^\s*(?:\d+[.)]\s*)+/, "").trim())
    .filter(Boolean);
}

function cleanStudentText(value: unknown): string {
  return String(value ?? "")
    .replace(
      /^\s*(?:(?:\(?\s*\d+\s*MARKS?\s*\)?|MCQ|MULTIPLE[\s-]*CHOICE|ASSERTION[\s-]*[-–]?\s*REASON|VERY\s+SHORT\s+ANSWER|SHORT\s+ANSWER|LONG\s+ANSWER|OBJECTIVE|TRUE\s*\/\s*FALSE|FILL\s*IN\s*THE\s*BLANKS?|MATCH\s*THE\s*FOLLOWING|ONE\s*WORD\s*ANSWER)\s*[:\-–.)]?\s*)+/i,
      ""
    )
    .trim();
}

function sectionFor(question: Question): string {
  const q = question as any;
  const type = String(q?.type ?? q?.question_type ?? "").toLowerCase();

  const isObjective =
    Boolean(q?.options?.length) ||
    /mcq|multiple.?choice|assertion.?reason|true.?false|fill.?in|match|objective/.test(
      type
    );

  if (isObjective) return "Section A";

  const marks = questionMarks(question);
  if (marks <= 2) return "Section B";
  if (marks <= 3) return "Section C";
  if (marks <= 5) return "Section D";
  return "Section E";
}

function orderedSections(questions: Question[]) {
  const order = [
    "Section A",
    "Section B",
    "Section C",
    "Section D",
    "Section E",
  ];

  return order
    .map((title) => ({
      title,
      questions: questions.filter(
        (question) => sectionFor(question) === title
      ),
    }))
    .filter((section) => section.questions.length > 0);
}

export default function PaperCanvas({
  questions,
  removeQuestion,
  setOrTarget,
  orTarget,
  template,
  schoolName,
  examName,
  paperTitle,
  className,
  subjectName,
  examDate,
  duration,
  totalMarks: targetMarks,
  calculatedMarks,
  instructions,
  readOnly = false,
}: Props) {
  const { isOver, setNodeRef } = useDroppable({
    id: "paper-drop-zone",
  });

  const actualMarks =
    calculatedMarks ?? totalMarks(questions);

  const hasMismatch =
    Number.isFinite(Number(targetMarks)) &&
    Number(targetMarks) !== actualMarks;

  const sections = orderedSections(questions);
  const cleanLines = cleanInstructions(instructions);

  let questionNumber = 0;

  return (
    <div
      ref={setNodeRef}
      className={`relative mx-auto min-h-[720px] w-full max-w-[760px] rounded-[8px] border bg-white p-8 shadow-[0_16px_40px_rgba(47,38,31,0.10)] transition ${
        isOver
          ? "border-[var(--color-brand)] ring-4 ring-[rgba(122,35,59,0.12)]"
          : "border-[var(--color-border)]"
      }`}
    >
      <div
        className="border-b-2 pb-5"
        style={{ borderColor: template.headerColor || "#7a233b" }}
      >
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-4 text-sm">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--color-text-muted)]">
              Institute
            </p>
            <h2
              className="mt-1 text-xl font-bold"
              style={{
                fontFamily: template.fontFamily,
                color:
                  template.headerTextColor ||
                  template.headerColor ||
                  "#7a233b",
              }}
            >
              {schoolName || "Institute name not set"}
            </h2>
          </div>

          <div className="text-center">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--color-text-muted)]">
              Examination
            </p>
            <h3 className="mt-1 text-lg font-semibold">
              {paperTitle?.trim() || examName || "Question Paper"}
            </h3>
          </div>

          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--color-text-muted)]">
              Subject
            </p>
            <p className="mt-1 font-semibold">{subjectName || "—"}</p>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              {className || "Class"}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 rounded-[8px] bg-[var(--color-surface-muted)] px-4 py-3 text-xs">
          <span>Date: {examDate || "________"}</span>
          <span className="text-center">
            Time: {duration || "________"}
          </span>
          <span className="text-right font-semibold">
            Maximum Marks: {actualMarks}
          </span>
        </div>
      </div>

      {hasMismatch && (
        <div
          className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="alert"
        >
          <strong>Marks mismatch:</strong> The selected questions total{" "}
          {actualMarks} marks, but the target is {targetMarks} marks.
        </div>
      )}

      {cleanLines.length > 0 && (
        <div className="mt-5 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            General Instructions
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6">
            {cleanLines.map((line, index) => (
              <li key={`${index}-${line}`}>{line}</li>
            ))}
          </ol>
        </div>
      )}

      {questions.length === 0 && (
        <div className="my-10 rounded-[12px] border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-muted)] px-6 py-16 text-center">
          <p className="font-semibold text-[var(--color-text)]">
            {readOnly ? "No questions in this paper" : "Drop questions here"}
          </p>
          {!readOnly && (
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">
              Drag a question from Suggested Questions into this paper.
            </p>
          )}
        </div>
      )}

      <div className="mt-7 space-y-7">
        {sections.map((section) => (
          <section key={section.title}>
            <h4 className="mb-4 border-b border-[var(--color-border)] pb-2 text-sm font-bold uppercase tracking-wide text-[var(--color-brand)]">
              {section.title}
            </h4>

            <SortableContext
              items={section.questions.map((question) => question.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-5">
                {section.questions.map((q) => {
                  questionNumber += 1;
                  const marks = questionMarks(q);

                  return (
                    <SortableQuestion key={q.id} question={q}>
                      <div
                        className={`rounded-[10px] border p-5 ${
                          orTarget?.id === q.id
                            ? "border-orange-400 bg-orange-50"
                            : "border-[var(--color-border)]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-3">
                              <span className="shrink-0 font-semibold">
                                Q{questionNumber}.
                              </span>
                              <p
                                className="font-medium leading-7"
                                style={{
                                  fontFamily: template.fontFamily,
                                  fontSize: template.questionFont,
                                }}
                              >
                                {cleanStudentText(q.stem)}
                              </p>
                            </div>

{Array.isArray(q.options) &&
                              q.options.length > 0 && (
                                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                                  {q.options.map((option) => (
                                    <div key={option.id} className="flex gap-1">
                                      <span className="font-semibold">
                                        {option.id}.
                                      </span>
                                      <span className="line-clamp-2">{option.text}</span>
                                    </div>
                                  ))}
                                </div>
                              )}

                            {template.showMarks && marks > 0 && (
                              <p className="ml-8 mt-3 text-xs font-semibold text-[var(--color-brand)] print:hidden">
                                {marks} {marks === 1 ? "mark" : "marks"}
                              </p>
                            )}
                          </div>

                          {!readOnly && (
                            <div className="gap-2 print:hidden">
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setOrTarget(q);
                                }}
                                className={`rounded-[7px] px-3 py-2 text-xs font-semibold text-white ${
                                  orTarget?.id === q.id
                                    ? "bg-orange-700"
                                    : "bg-orange-500 hover:bg-orange-600"
                                }`}
                              >
                                {orTarget?.id === q.id ? "Adding OR" : "+ OR"}
                              </button>

                              <button
                                type="button"
                                onClick={() => removeQuestion(q.id)}
                                className="rounded-[7px] border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>

                        {q.orQuestions?.map((orQ, orIndex) => (
                          <div
                            key={`${orQ.id}-${orIndex}`}
                            className="mt-5 border-t border-orange-200 pt-4"
                          >
                            <p className="text-center text-xs font-bold uppercase tracking-wide text-orange-700">
                              OR
                            </p>
                            <p className="mt-2 text-sm leading-6" style={{
                              fontFamily: template.fontFamily,
                              fontSize: template.questionFont,
                            }}>
                              {cleanStudentText(orQ.stem)}
                            </p>
                            {template.showMarks && questionMarks(orQ) > 0 && (
                              <p className="mt-2 text-xs font-semibold text-[var(--color-brand)] print:hidden">
                                {questionMarks(orQ)}{" "}
                                {questionMarks(orQ) === 1 ? "mark" : "marks"}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </SortableQuestion>
                  );
                })}
              </div>
            </SortableContext>
          </section>
        ))}
      </div>

{!readOnly && template.footer?.trim() &&
  template.footer.trim().toLowerCase() !== "all the best!" && (
    <div className="mt-8 flex items-center justify-between border-t border-[var(--color-border)] pt-4 text-xs text-[var(--color-text-muted)]">
      <span>{template.footer}</span>
      {template.showPageNumbers && <span>Page 1</span>}
    </div>
  )}
    </div>
  );
}