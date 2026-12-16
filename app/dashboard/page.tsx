"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FileText,
  FileClock,
  ArrowRight,
  Plus,
  ChevronRight,
  Phone,
  Mail,
  Headphones,
  CalendarDays,
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";

type SavedPaper = {
  id?: string;
  title?: string;
  className?: string;
  totalMarks?: number;
  createdAt?: string;
  questions?: unknown[];
  paperData?: any;
};

type Draft = {
  id?: string;
  name?: string;
  className?: string;
  subject?: string;
  totalMarks?: number;
  paperQuestions?: unknown[];
  draftData?: any;
  updatedAt?: string;
  title?: string;
};

export default function Dashboard() {
  const [username, setUsername] = useState("User");
  const [papers, setPapers] = useState<SavedPaper[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);

  useEffect(() => {
    let active = true;
    setUsername(localStorage.getItem("username") || "User");
    Promise.all([
      fetch("/api/papers", { cache: "no-store" }).then(async (r) => { const d = await r.json(); if (!r.ok || !d.success) throw new Error(d.message); return (d.papers || []).map((row: any) => ({ ...row.paperData, id: row.id, title: row.title, createdAt: row.createdAt, paperData: row.paperData })); }),
      fetch("/api/drafts", { cache: "no-store" }).then(async (r) => { const d = await r.json(); if (!r.ok || !d.success) throw new Error(d.message); return d.drafts || []; }),
    ]).then(([savedPapers, savedDrafts]) => { if (active) { setPapers(savedPapers as SavedPaper[]); setDrafts(savedDrafts as Draft[]); } })
      .catch((error) => console.error("DASHBOARD DATA LOAD ERROR:", error));
    return () => { active = false; };
  }, []);

  const papersThisMonth = useMemo(() => {
    const now = new Date();

    return papers.filter((paper) => {
      if (!paper.createdAt) return false;
      const date = new Date(paper.createdAt);
      return (
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    }).length;
  }, [papers]);

  const recentPapers = useMemo(() => {
    return [...papers]
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      })
      .slice(0, 5);
  }, [papers]);

  const openPaper = (paper: SavedPaper) => {
    localStorage.setItem("paperData", JSON.stringify(paper.paperData || paper));
    window.location.href = "/builders/preview";
  };

  const resumeDraft = (draft: Draft) => {
    localStorage.setItem("paperDraft", JSON.stringify(draft.draftData || draft));
    localStorage.setItem("paperDraftId", String(draft.id || ""));
    window.location.href = "/builders";
  };

  const formattedToday = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-[#FAF7F1]">
        <div className="mx-auto max-w-[1500px]">
          <div className="mb-7 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="mb-2 text-xs font-medium text-[#81766B]">
                {formattedToday}
              </p>
              <h1
                className="text-3xl font-semibold text-[#302820] md:text-[38px]"
                style={{ fontFamily: "Source Serif 4, serif" }}
              >
                Your assessment workspace
              </h1>
              <p className="mt-2 text-sm text-[#81766B]">
                Continue your work or start something new.
              </p>
            </div>

            <Link
              href="/create-paper"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#812541] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#692038]"
              style={{ color: "#fff" }}
            >
              <Plus size={17} />
              Create paper
            </Link>
          </div>

          <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
            <section className="relative min-h-[180px] overflow-hidden rounded-xl bg-[#812541] p-6 text-white shadow-sm">
              <div className="relative z-10">
                <div className="mb-3 flex items-center gap-2 text-xs text-white/80">
                  <FileClock size={16} />
                  Continue where you left off
                </div>

                {drafts.length === 0 ? (
                  <>
                    <h2
                      className="text-xl font-semibold text-white"
                      style={{ fontFamily: "Source Serif 4, serif", color: "#fff" }}
                    >
                      No saved drafts yet
                    </h2>
                    <p className="mt-2 text-xs text-white/80">
                      Your saved work will appear here.
                    </p>
                    <Link
                      href="/create-paper"
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-[#812541] hover:bg-[#F7EBDD]"
                    >
                      Start a paper <ArrowRight size={14} />
                    </Link>
                  </>
                ) : (
                  (() => {
                    const draft = drafts[drafts.length - 1];
                    return (
                      <>
                        <h2
                          className="max-w-md text-xl font-semibold text-white"
                          style={{ fontFamily: "Source Serif 4, serif", color: "#fff" }}
                        >
                          {draft.name || "Your saved draft"}
                        </h2>
                        <p className="mt-2 text-xs text-white/80">
                          {[draft.className, draft.subject].filter(Boolean).join(" · ") ||
                            "Continue editing your paper"}
                        </p>
                        <button
                          onClick={() => resumeDraft(draft)}
                          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-[#812541] transition hover:bg-[#F7EBDD]"
                        >
                          Resume in builder <ArrowRight size={14} />
                        </button>
                      </>
                    );
                  })()
                )}
              </div>
              <FileText
                className="absolute -bottom-8 -right-5 text-white/[0.08]"
                size={150}
                aria-hidden="true"
              />
            </section>

            <section className="rounded-xl border border-[#E9DFD1] bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#81766B]">
                    Your paper activity
                  </p>
                  <h2
                    className="mt-1 text-xl font-semibold text-[#302820]"
                    style={{ fontFamily: "Source Serif 4, serif" }}
                  >
                    Workspace overview
                  </h2>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F7EBDD] text-[#812541]">
                  <FileText size={18} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-[#FAF7F1] p-4">
                  <p className="text-xs font-medium text-[#81766B]">
                    Papers created
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-[#302820]">
                    {papers.length}
                  </p>
                  <p className="mt-1 text-xs text-[#81766B]">All saved papers</p>
                </div>
                <div className="rounded-lg bg-[#FAF7F1] p-4">
                  <p className="text-xs font-medium text-[#81766B]">This month</p>
                  <p className="mt-2 text-2xl font-semibold text-[#812541]">
                    {papersThisMonth}
                  </p>
                  <p className="mt-1 text-xs text-[#81766B]">Papers created</p>
                </div>
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_260px]">
            <section className="overflow-hidden rounded-xl border border-[#E9DFD1] bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-[#EEE6DC] px-5 py-4">
                <div>
                  <h2
                    className="text-xl font-semibold text-[#302820]"
                    style={{ fontFamily: "Source Serif 4, serif" }}
                  >
                    Recent papers
                  </h2>
                  <p className="mt-1 text-xs text-[#81766B]">
                    Your latest saved assessment papers
                  </p>
                </div>
                <Link
                  href="/papers"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#812541] hover:underline"
                >
                  View all <ArrowRight size={14} />
                </Link>
              </div>

              {recentPapers.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F7EBDD] text-[#812541]">
                    <FileText size={22} />
                  </div>
                  <h3
                    className="mt-4 text-lg font-semibold text-[#302820]"
                    style={{ fontFamily: "Source Serif 4, serif" }}
                  >
                    No papers created yet
                  </h3>
                  <p className="mt-1 text-xs text-[#81766B]">
                    Your saved papers will appear here.
                  </p>
                  <Link
                    href="/create-paper"
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#812541] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#692038]"
                    style={{ color: "#fff" }}
                  >
                    <Plus size={15} /> Create your first paper
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-[#FCFAF7]">
                      <tr>
                        {["Paper", "Standard", "Marks", "Status", ""].map(
                          (heading, index) => (
                            <th
                              key={heading || `action-${index}`}
                              className="whitespace-nowrap px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#93877A]"
                            >
                              {heading}
                            </th>
                          )
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {recentPapers.map((paper, index) => (
                        <tr
                          key={paper.id || `${paper.title}-${index}`}
                          className="border-t border-[#F0EAE1] transition hover:bg-[#FCFAF7]"
                        >
                          <td className="px-5 py-3">
                            <button
                              onClick={() => openPaper(paper)}
                              className="text-left"
                            >
                              <p className="text-sm font-semibold text-[#302820] hover:text-[#812541]">
                                {paper.title || "Untitled paper"}
                              </p>
                              <p className="mt-1 text-[11px] text-[#93877A]">
                                {paper.questions?.length || 0} questions
                              </p>
                            </button>
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-xs text-[#71665B]">
                            {paper.className || "—"}
                          </td>
                          <td className="px-5 py-3 text-xs text-[#71665B]">
                            {paper.totalMarks ?? "—"}
                          </td>
                          <td className="px-5 py-3">
                            <span className="inline-flex rounded-full bg-[#F1E9DF] px-2.5 py-1 text-[10px] font-medium text-[#812541]">
                              Saved
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right">
                            <button
                              onClick={() => openPaper(paper)}
                              className="text-[#812541] hover:translate-x-1"
                              aria-label={`Open ${paper.title || "paper"}`}
                            >
                              <ChevronRight size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <aside className="space-y-4">
              <section className="rounded-xl border border-[#E9DFD1] bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <CalendarDays size={16} className="text-[#812541]" />
                  <h2
                    className="text-lg font-semibold text-[#302820]"
                    style={{ fontFamily: "Source Serif 4, serif" }}
                  >
                    Your drafts
                  </h2>
                </div>
                <p className="mt-2 text-xs text-[#81766B]">
                  {drafts.length
                    ? `${drafts.length} saved draft${drafts.length === 1 ? "" : "s"}`
                    : "Your saved drafts will appear here."}
                </p>
                {drafts.length > 0 && (
                  <button
                    onClick={() => resumeDraft(drafts[drafts.length - 1])}
                    className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#812541] hover:underline"
                  >
                    Continue editing <ArrowRight size={14} />
                  </button>
                )}
                <Link
                  href="/drafts"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#812541] hover:underline"
                >
                  View all drafts <ArrowRight size={14} />
                </Link>
              </section>

              <section className="rounded-xl border border-[#E9DFD1] bg-white p-5 shadow-sm">
                <h2
                  className="text-lg font-semibold text-[#302820]"
                  style={{ fontFamily: "Source Serif 4, serif" }}
                >
                  Start something
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#81766B]">
                  Ready to create your next assessment?
                </p>
                <Link
                  href="/create-paper"
                  className="mt-4 flex items-center justify-between rounded-lg border border-[#E9DFD1] px-3 py-2.5 text-xs font-semibold text-[#812541] transition hover:bg-[#FAF7F1]"
                >
                  <span className="flex items-center gap-2">
                    <Plus size={15} /> Create a new paper
                  </span>
                  <ArrowRight size={15} />
                </Link>
                <Link
                  href="/templates"
                  className="mt-2 flex items-center justify-between rounded-lg border border-[#E9DFD1] px-3 py-2.5 text-xs font-semibold text-[#71665B] transition hover:bg-[#FAF7F1]"
                >
                  <span className="flex items-center gap-2">
                    <FileText size={15} /> Browse templates
                  </span>
                  <ArrowRight size={15} />
                </Link>
              </section>

              <section className="rounded-xl border border-[#E9DFD1] bg-[#F7EBDD] p-5">
                <h2
                  className="text-lg font-semibold text-[#812541]"
                  style={{ fontFamily: "Source Serif 4, serif" }}
                >
                  Need help?
                </h2>
                <p className="mt-1 text-[11px] text-[#81766B]">
                  Paper Tree Educational Studio
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[#51463C]">
                  Have a question about Paper Setter? Contact our team.
                </p>
                <div className="mt-4 space-y-2.5">
                  <a
                    href="tel:+918869036903"
                    className="flex items-center gap-2 text-xs font-semibold text-[#812541] hover:underline"
                  >
                    <Phone size={15} />
                    <span>+91 88690 36903</span>
                  </a>
                  <a
                    href="mailto:info@papertreestudio.in"
                    className="flex items-center gap-2 break-all text-xs font-semibold text-[#812541] hover:underline"
                  >
                    <Mail size={15} />
                    <span>info@papertreestudio.in</span>
                  </a>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}