"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import DashboardLayout from "@/components/DashboardLayout";
import { replacePaperState } from "@/lib/paperState";
import { CalendarDays, Copy, FileText, Plus, Trash2, Eye } from "lucide-react";
import { currentUser, requireUser } from "@/lib/auth-client";
import type { SessionUser } from "@/lib/types/auth";

type SavedPaper = {
  id: number | string;
  title?: string;
  className?: string;
  subject?: string;
  totalMarks?: number;
  createdAt?: string;
  questions?: unknown[];
  paperData?: any;
  instituteCode?: string;
  createdBy?: string;
};

export default function PapersPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [papers, setPapers] = useState<SavedPaper[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const u = await currentUser();
      setUser(u);

      if (!user) return;

      let active = true;
      fetch("/api/papers", { cache: "no-store" })
        .then(async (response) => {
          const data = await response.json();
          if (!response.ok || !data.success) throw new Error(data.message || "Unable to load papers.");
          
          let filteredPapers: SavedPaper[] = [];
          if (user.role === "admin") {
            filteredPapers = (data.papers || []).map((row: any) => ({
              ...row.paperData,
              id: row.id,
              title: row.title,
              createdAt: row.createdAt,
              paperData: row.paperData,
              instituteCode: row.instituteCode,
              createdBy: row.createdBy,
            }));
          } else {
            if (user.instituteCode && data.papers) {
              filteredPapers = (data.papers || [])
                .filter((row: any) => row.instituteCode === user.instituteCode)
                .map((row: any) => ({
                  ...row.paperData,
                  id: row.id,
                  title: row.title,
                  createdAt: row.createdAt,
                  paperData: row.paperData,
                  instituteCode: row.instituteCode,
                  createdBy: row.createdBy,
                }));
            }
          }
          
          if (active) setPapers(filteredPapers);
        })
        .catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load papers."));
      return () => { active = false; };
    })();
  }, []);

  const totalQuestions = useMemo(
    () => papers.reduce((sum, paper) => sum + (paper.questions?.length || 0), 0),
    [papers]
  );

  function openPaper(paper: SavedPaper) {
    replacePaperState({
      ...(paper.paperData || paper),
      id: paper.id,
      draftId: undefined,
      title: paper.title || (paper.paperData?.title as string) || "Untitled paper",
    });
    window.location.href = "/builders/preview";
  }

  async function deletePaper(id: SavedPaper["id"]) {
    const u = await requireUser();
    if (!u || u.role !== "admin") {
      setError("Only admin can permanently delete papers.");
      return;
    }
    
    setError("");
    const response = await fetch(`/api/papers?id=${encodeURIComponent(String(id))}`, { method: "DELETE" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) {
      setError(data.message || "Paper could not be deleted.");
      return;
    }
    setPapers((current) => current.filter((paper) => paper.id !== id));
  }

  async function duplicatePaper(paper: SavedPaper) {
    setError("");
    const duplicate = { ...(paper.paperData || paper), id: crypto.randomUUID(), title: `${paper.title || "Untitled paper"} (Copy)` };
    const response = await fetch("/api/papers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: duplicate.id, title: duplicate.title, paperData: duplicate }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) {
      setError(data.message || "Paper could not be duplicated.");
      return;
    }
    setPapers((current) => [{ ...duplicate, createdAt: new Date().toISOString() }, ...current]);
  }

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-[#8a1e3b]">Your workspace</p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#302923]" style={{ fontFamily: "Source Serif 4, Georgia, serif" }}>My Papers</h1>
            <p className="mt-2 text-sm text-[#746b62]">View, reuse and manage your generated assessment papers.</p>
          </div>
          <Link href="/create-paper" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#8a1e3b] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#74172f]">
            <Plus size={17} /> Create paper
          </Link>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-[#e6dbce] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><span className="text-sm text-[#746b62]">Saved papers</span><FileText size={19} className="text-[#8a1e3b]" /></div>
            <p className="mt-3 text-3xl font-semibold text-[#302923]" style={{ fontFamily: "Source Serif 4, Georgia, serif" }}>{papers.length}</p>
          </div>
          <div className="rounded-xl border border-[#e6dbce] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><span className="text-sm text-[#746b62]">Questions across papers</span><Copy size={18} className="text-[#8a1e3b]" /></div>
            <p className="mt-3 text-3xl font-semibold text-[#302923]" style={{ fontFamily: "Source Serif 4, Georgia, serif" }}>{totalQuestions}</p>
          </div>
          <div className="rounded-xl border border-[#e6dbce] bg-white p-5 shadow-sm sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between"><span className="text-sm text-[#746b62]">Latest activity</span><CalendarDays size={18} className="text-[#8a1e3b]" /></div>
            <p className="mt-3 text-base font-semibold text-[#302923]">{papers[0]?.createdAt || "No papers yet"}</p>
          </div>
        </div>

        {error && (
          <p role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>
        )}

        {papers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d9cbbb] bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#f8edf0] text-[#8a1e3b]"><FileText size={22} /></div>
            <h2 className="mt-4 text-lg font-semibold text-[#302923]" style={{ fontFamily: "Source Serif 4, Georgia, serif" }}>No saved papers yet</h2>
            <p className="mt-1 text-sm text-[#746b62]">Create your first paper and it will appear here.</p>
            <Link href="/create-paper" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#8a1e3b] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#74172f]"><Plus size={16} /> Create new paper</Link>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {papers.map((paper) => (
              <article key={paper.id} className="overflow-hidden rounded-xl border border-[#e6dbce] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start gap-3 p-5">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#f8edf0] text-[#8a1e3b]"><FileText size={19} /></div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold text-[#302923]">{paper.title || "Untitled paper"}</h2>
                    <p className="mt-1 text-xs text-[#746b62]">{[paper.className, paper.subject].filter(Boolean).join(" · ") || "Assessment paper"}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-[#746b62]">
                      <span className="rounded-md bg-[#f7f3ee] px-2.5 py-1">{paper.questions?.length || 0} questions</span>
                      {paper.totalMarks != null && <span className="rounded-md bg-[#f7f3ee] px-2.5 py-1">{paper.totalMarks} marks</span>}
                      {paper.createdAt && <span className="rounded-md bg-[#f7f3ee] px-2.5 py-1">{paper.createdAt}</span>}
                    </div>
                  </div>
                </div>
                <footer className="flex flex-wrap gap-2 border-t border-[#eee6de] bg-[#fdfbf8] px-5 py-3">
                  <button onClick={() => openPaper(paper)} className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-[#8a1e3b] px-3 text-xs font-semibold text-white hover:bg-[#74172f]"><Eye size={15} /> Open paper</button>
                  {user?.role === "admin" ? (
                    <button onClick={() => deletePaper(paper.id)} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#ead7d5] bg-white px-3 text-xs font-semibold text-[#a33e42] hover:bg-[#fff3f2]"><Trash2 size={14} /> Delete</button>
                  ) : (
                    <button onClick={() => setError("Only admin can permanently delete papers. Use Archive instead.")} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#ead7d5] bg-white px-3 text-xs font-semibold text-[#a33e42] hover:bg-[#fff3f2]"><Trash2 size={14} /> Archive</button>
                  )}
                </footer>
              </article>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}