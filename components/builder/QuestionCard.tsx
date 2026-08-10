"use client";

import React from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";

import type { Question } from "@/types/question";

interface Props {
  question: Question;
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
    data: {
      question,
    },
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="bg-white border border-[var(--color-border)] rounded-xl p-4 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow"
    >
      {/* Question header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <p className="text-sm font-semibold text-[var(--color-brand)]">
            {question.type || "Question"}
          </p>

          <p className="mt-2 text-sm font-medium text-[var(--color-text)] leading-6">
            {question.stem}
          </p>
        </div>
      </div>

      {/* Question information */}
      <div className="mt-4 space-y-2">
        {question.subject && (
          <div className="flex gap-2 text-sm text-[var(--color-text)]">
            <span className="font-semibold">Subject:</span>
            <span>{question.subject}</span>
          </div>
        )}

        {question.chapter?.title && (
          <div className="flex gap-2 text-sm text-[var(--color-text)]">
            <span className="font-semibold">Chapter:</span>
            <span>{question.chapter.title}</span>
          </div>
        )}

        {question.difficulty && (
          <div className="flex gap-2 text-sm text-[var(--color-text)]">
            <span className="font-semibold">Difficulty:</span>
            <span>{question.difficulty}</span>
          </div>
        )}
      </div>

      {/* Options */}
      {Array.isArray(question.options) &&
        question.options.length > 0 && (
          <div className="mt-4 space-y-2">
            {question.options.map((option, index) => {
              const optionId =
                option?.id ?? `${question.id}-option-${index}`;

              const optionText = option.text;
                "";

              return (
                <div
                  key={optionId}
                  className="flex items-start gap-2 text-sm text-[var(--color-text)]"
                >
                  <span className="font-semibold">
                    {String.fromCharCode(65 + index)}.
                  </span>

                  <span>{optionText}</span>
                </div>
              );
            })}
          </div>
        )}
    </article>
  );
}