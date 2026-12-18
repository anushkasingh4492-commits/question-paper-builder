"use client";

import React from "react";
import { GripVertical } from "lucide-react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import type { Question } from "@/types/question";

interface Props {
  question: Question;
}

function getMarks(question: Question): number {
  const q = question as any;
  const own = Math.max(0, Number(q?.marks ?? q?.mark ?? 0) || 0);
  const alternatives = Array.isArray(q?.orQuestions)
    ? q.orQuestions.map((item: any) =>
        Math.max(0, Number(item?.marks ?? item?.mark ?? 0) || 0)
      )
    : [];

  return Math.max(own, ...alternatives, 0);
}

export default function QuestionCard({ question }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: question.id,
    data: { question },
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.45 : 1,
  };

  const marks = getMarks(question);

  return (
    <article
      ref={setNodeRef}
      style={style}
      className="group rounded-[12px] border border-[var(--color-border)] bg-white p-4 transition hover:border-[var(--color-brand)] hover:shadow-[var(--shadow-card)]"
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          {...listeners}
          {...attributes}
          className="mt-0.5 flex h-9 w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] active:cursor-grabbing"
          aria-label="Drag question"
          title="Drag question"
        >
          <GripVertical size={18} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] font-semibold text-[var(--color-brand)]">
              {question.type || question.question_type || "Question"}
            </p>

            {marks > 0 && (
              <span className="shrink-0 rounded-full bg-[var(--color-paper-100)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-brand)]">
                {marks} {marks === 1 ? "mark" : "marks"}
              </span>
            )}
          </div>

          <p className="mt-2 text-sm font-medium leading-6 text-[var(--color-text)]">
            {question.stem}
          </p>

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--color-text-muted)]">
            {question.subject && <span>{question.subject}</span>}
            {question.chapter?.title && (
              <span>{question.chapter.title}</span>
            )}
            {question.difficulty && <span>{question.difficulty}</span>}
          </div>

          {Array.isArray(question.options) && question.options.length > 0 && (
            <div className="mt-3 grid gap-1 text-xs text-[var(--color-text-muted)] sm:grid-cols-2">
              {question.options.slice(0, 4).map((option, index) => (
                <div
                  key={option.id || index}
                  className="flex gap-2"
                >
                  <span className="font-semibold text-[var(--color-text)]">
                    {option.id || String.fromCharCode(65 + index)}.
                  </span>
                  <span className="line-clamp-2">{option.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}