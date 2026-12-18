"use client";

import { GripVertical } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export default function SortableQuestion({
  question,
  children,
}: {
  question: any;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: question.id,
    data: { question },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative">
      <div className="mb-2 flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
        <button
          type="button"
          {...listeners}
          {...attributes}
          className="flex cursor-grab touch-none items-center gap-1 rounded-[7px] border border-[var(--color-border)] bg-white px-2 py-1 active:cursor-grabbing print:hidden"
          title="Drag to reorder"
        >
          <GripVertical size={14} />
          Reorder
        </button>
      </div>
      {children}
    </div>
  );
}
