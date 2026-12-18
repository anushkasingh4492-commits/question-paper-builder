"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export default function HeaderItem({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="mb-2 cursor-move rounded-lg border bg-white p-3 shadow-sm hover:bg-[#7a233b]/10 print:transform-none print:transition-none print:cursor-auto print:shadow-none"
    >
      <span className="mr-1.5 select-none print:hidden" aria-hidden="true">
        ☰
      </span>
      {children}
    </div>
  );
}