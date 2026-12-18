"use client";

import React from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Question } from "@/types/question";
import { Template } from "@/types/template";
import SortableQuestion from "./builder/SortableQuestion";

interface Props {
  questions: Question[];
  removeQuestion: (id: string) => void;
  setOrTarget: React.Dispatch<React.SetStateAction<Question | null>>;
  orTarget: Question | null;
  template: Template;
  schoolName: string;
  examName: string;
  className: string;
  subjectName: string;
  examDate: string;
  duration: string;
  totalMarks: number;
  instructions: string;
}

export default function PaperCanvas({
  questions,
  removeQuestion,
  setOrTarget,
  orTarget,
  template,
  schoolName,
  examName,
  className,
  subjectName,
  examDate,
  duration,
  totalMarks,
  instructions,
}: Props) {
  const { isOver, setNodeRef } = useDroppable({ id: "paper-drop-zone" });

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
                color: template.headerTextColor || template.headerColor,
              }}
            >
              {schoolName || "Institute Name"}
            </h2>
          </div>

          <div className="text-center">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--color-text-muted)]">
              Examination
            </p>
            <h3 className="mt-1 text-lg font-semibold">{examName || "Question Paper"}</h3>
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
          <span className="text-center">Time: {duration || "________"}</span>
          <span className="text-right">Maximum Marks: {totalMarks}</span>
        </div>
      </div>

      <div className="mt-5 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          General Instructions
        </p>
        <div className="mt-2 space-y-1 text-sm leading-6 whitespace-pre-line">
          {instructions || "Add your instructions here."}
        </div>
      </div>

      {questions.length === 0 && (
        <div className="my-10 rounded-[12px] border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-muted)] px-6 py-16 text-center">
          <p className="font-semibold text-[var(--color-text)]">Drop questions here</p>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            Drag a question from Suggested Questions into this paper.
          </p>
        </div>
      )}

      <SortableContext
        items={questions.map((q) => q.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="mt-7 space-y-5">
          {questions.map((q, index) => (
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
                      <span className="shrink-0 font-semibold">Q{index + 1}.</span>
                      <p
                        className="font-medium leading-7"
                        style={{
                          fontFamily: template.fontFamily,
                          fontSize: template.questionFont,
                        }}
                      >
                        {q.stem}
                      </p>
                    </div>

                    {Array.isArray(q.options) && q.options.length > 0 && (
                      <div className="ml-8 mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
                        {q.options.map((option) => (
                          <div key={option.id}>
                            <span className="font-semibold">{option.id}.</span> {option.text}
                          </div>
                        ))}
                      </div>
                    )}

                    {template.showMarks && (
                      <p className="ml-8 mt-3 text-xs font-semibold text-[var(--color-brand)]">
                        {Number(q.marks ?? 1)} {Number(q.marks ?? 1) === 1 ? "mark" : "marks"}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">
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
                </div>

                {q.orQuestions?.length ? (
                  <div className="mt-5 border-t border-orange-200 pt-4">
                    {q.orQuestions.map((orQ, orIndex) => (
                      <div key={`${orQ.id}-${orIndex}`} className="mt-3 rounded-[8px] bg-orange-50 p-4">
                        <div className="text-center text-xs font-bold uppercase tracking-wide text-orange-700">
                          OR
                        </div>
                        <p className="mt-2 text-sm leading-6">{orQ.stem}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </SortableQuestion>
          ))}
        </div>
      </SortableContext>

      <div className="mt-8 flex items-center justify-between border-t border-[var(--color-border)] pt-4 text-xs text-[var(--color-text-muted)]">
        <span>{template.footer || "All the Best!"}</span>
        {template.showPageNumbers && <span>Page 1</span>}
      </div>
    </div>
  );
}
