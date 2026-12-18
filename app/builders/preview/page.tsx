"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileText, Printer } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import PaperCanvas from "@/components/builder/PaperCanvas";
import {
  readPaperState,
  writePaperState,
  type PaperState,
} from "@/lib/paperState";
import type { Question } from "@/types/question";

function marksOf(question: Question): number {
  const own = Number(question.marks ?? question.mark ?? 1);
  const alternatives = (question.orQuestions || []).map((item) =>
    Number(item.marks ?? item.mark ?? own)
  );
  return Math.max(own, ...alternatives, 1);
}

function sectionOrder(question: Question): number {
  const type = String(question.type || question.question_type || "").toLowerCase();
  const isObjective =
    Boolean(question.options?.length) ||
    /mcq|multiple|assertion|true|false|fill|match|objective/.test(type);

  if (isObjective || marksOf(question) <= 1) return 1;
  if (marksOf(question) <= 2) return 2;
  if (marksOf(question) <= 3) return 3;
  if (marksOf(question) <= 5) return 4;
  return 5;
}

function fixCapitalization(text: string): string {
  return text.replace(
    /\b(Therefore|Hence|Thus|Consequently)\s*,\s*(\w)/i,
    (_, transition, word) => `${transition}, ${word.toLowerCase()}`
  );
}

function formatAnswer(question: Question): string {
  const answer = question.answer;

  if (question.options?.length && answer) {
    const requested = String(answer.option_id || answer.text || "")
      .trim()
      .toLowerCase();
    const index = question.options.findIndex((option) => {
      const optionId = String(option.id || "").trim().toLowerCase();
      const optionText = String(option.text || "").trim().toLowerCase();
      return optionId === requested || optionText === requested;
    });

    if (index >= 0) {
      const option = question.options[index];
      const letter = option.id || String.fromCharCode(65 + index);
      const explanation = answer.explanation
        ? ` — ${answer.explanation}`
        : "";
      let formatted = `(${letter}) ${option.text}`;
      if (explanation) formatted += explanation;

      formatted = fixCapitalization(formatted);
      return formatted;
    }
  }

  if (answer?.text) return fixCapitalization(answer.text);
  if (answer?.explanation) return fixCapitalization(answer.explanation);
  return "Refer to marking scheme.";
}

export default function PreviewPage() {
  const router = useRouter();
  const [state, setState] = useState<PaperState | null>(null);
  const [viewMode, setViewMode] = useState<"student" | "teacher">("student");

  useEffect(() => {
    setState(readPaperState());
  }, []);

  const orderedQuestions = useMemo(
    () =>
      [...(state?.questions || [])].sort(
        (left, right) => sectionOrder(left) - sectionOrder(right)
      ),
    [state?.questions]
  );

  const calculatedMarks = useMemo(
    () => orderedQuestions.reduce((sum, question) => sum + marksOf(question), 0),
    [orderedQuestions]
  );

  function goBack() {
    if (state) writePaperState(state);
    router.push("/builders");
  }

  if (!state) {
    return (
      <DashboardLayout>
        <p className="p-8 text-sm text-[var(--color-text-muted)]">
          Loading preview…
        </p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-[1100px] px-4 py-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 print:hidden">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-brand)]">
              Paper preview
            </p>
            <h1 className="text-3xl font-semibold text-[var(--color-text)]">
              {state.title || "Untitled paper"}
            </h1>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">
              {[state.board, state.class, state.subject].filter(Boolean).join(" · ") ||
                "Question paper"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-[8px] border border-[var(--color-border)] bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode("student")}
                className={`rounded-[6px] px-3 py-2 text-xs font-semibold ${
                  viewMode === "student"
                    ? "bg-[var(--color-brand)] text-white"
                    : "text-[var(--color-text-muted)]"
                }`}
              >
                Student copy
              </button>
              <button
                type="button"
                onClick={() => setViewMode("teacher")}
                className={`rounded-[6px] px-3 py-2 text-xs font-semibold ${
                  viewMode === "teacher"
                    ? "bg-[var(--color-brand)] text-white"
                    : "text-[var(--color-text-muted)]"
                }`}
              >
                Teacher copy
              </button>
            </div>

            <button
              type="button"
              onClick={goBack}
              className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--color-border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
            >
              <ArrowLeft size={16} />
              Back to builder
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--color-brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-brand-dark)]"
            >
              <Printer size={16} />
              Print / download
            </button>
          </div>
        </div>

        <PaperCanvas
          questions={state.questions}
          removeQuestion={() => undefined}
          setOrTarget={() => undefined}
          orTarget={null}
          template={state.template || {}}
          schoolName={state.schoolName || ""}
          examName={state.examName || state.title}
          paperTitle={state.title}
          className={state.className || state.class}
          subjectName={state.subjectName || state.subject}
          examDate={state.examDate || ""}
          duration={state.duration || ""}
          totalMarks={state.totalMarks}
          instructions={state.instructions}
          readOnly
        />

        {viewMode === "teacher" && (
          <section className="mt-6 rounded-[12px] border border-[var(--color-border)] bg-white p-6 shadow-[var(--shadow-card)]">
            <div className="mb-4 flex items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-[var(--color-brand)]" />
                <h2 className="text-lg font-semibold text-[var(--color-text)]">
                  Answer key &amp; marking scheme
                </h2>
              </div>
              <p className="text-sm text-[var(--color-text-muted)]">
                Total: {calculatedMarks} marks
              </p>
            </div>

            {orderedQuestions.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">
                No questions have been added to this paper yet.
              </p>
            ) : (
              <ol className="space-y-5 text-sm leading-6">
                {orderedQuestions.map((question, index) => (
                  <li key={question.id}>
                    <p className="font-semibold text-[var(--color-text)]">
                      Q{index + 1}. {formatAnswer(question)}
                    </p>
                    {question.orQuestions?.map((alternative, alternativeIndex) => (
                      <p
                        key={`${alternative.id}-${alternativeIndex}`}
                        className="mt-2 border-t border-dashed border-[var(--color-border)] pt-2 text-[var(--color-text-muted)]"
                      >
                        OR {alternativeIndex + 1}: {formatAnswer(alternative)}
                      </p>
                    ))}
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}
