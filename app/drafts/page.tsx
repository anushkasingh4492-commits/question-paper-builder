"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardLayout from "@/components/DashboardLayout";
import { replacePaperState } from "@/lib/paperState";
import { FileClock, FileText, Play, Plus, Trash2 } from "lucide-react";
import { currentUser, requireUser } from "@/lib/auth-client";
import type { SessionUser } from "@/lib/types/auth";

type Draft = {
  id: number | string;
  paperTitle?: string;
  subjectName?: string;
  className?: string;
  totalMarks?: number;
  updatedAt?: string;
  createdAt?: string;
  draftData?: Record<string, unknown>;
  instituteCode?: string;
  createdBy?: string;
};

export default function DraftsPage() {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const u = await currentUser();
      setUser(u);
    })();
  }, []);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    let active = true;
    fetch("/api/drafts", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.message || "Unable to load drafts.");
        
        let filteredDrafts: Draft[] = [];
        if (user.role === "admin") {
          filteredDrafts = Array.isArray(data.drafts) ? data.drafts : [];
        } else {
          if (user.instituteCode && data.drafts) {
            filteredDrafts = data.drafts.filter((d: any) => d.instituteCode === user.instituteCode);
          }
        }
        
        if (active) setDrafts(filteredDrafts as Draft[]);
      })
      .catch((reason) => { if (active) setError(reason.message || "Unable to load drafts."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.instituteCode, user?.role]);

  function openDraft(draft: Draft) {
    replacePaperState({
      ...(draft.draftData || {}),
      draftId: String(draft.id),
      id: undefined,
    });
    router.push("/builders");
  }

  async function deleteDraft(id: Draft["id"]) {
    const u = await requireUser();
    if (!u || u.role !== "admin") {
      setError("Only admin can permanently delete drafts.");
      return;
    }
    
    const response = await fetch(`/api/drafts?id=${encodeURIComponent(String(id))}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok || !data.success) { setError(data.message || "Draft could not be deleted."); return; }
    setDrafts((current) => current.filter((draft) => draft.id !== id));
  }

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-[#8a1e3b]">Continue working</p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#302923]" style={{ fontFamily: "Source Serif 4, Georgia, serif" }}>Saved Drafts</h1>
            <p className="mt-2 text-sm text-[#746b62]">Pick up where you left off and finish your assessment papers.</p>
          </div>
          <Link href="/create-paper" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#8a1e3b] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#74172f]"><Plus size={17} /> Create paper</Link>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#e6dbce] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><span className="text-sm text-[#746b62]">Open drafts</span><FileClock size={19} className="text-[#8a1e3b]" /></div>
            <p className="mt-3 text-3xl font-semibold text-[#302923]" style={{ fontFamily: "Source Serif 4, Georgia, serif" }}>{drafts.length}</p>
          </div>
          <div className="rounded-xl border border-[#e6dbce] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><span className="text-sm text-[#746b62]">Status</span><FileText size={19} className="text-[#8a1e3b]" /></div>
            <p className="mt-3 text-base font-semibold text-[#302923]">{drafts.length ? "Ready to continue" : "All caught up"}</p>
          </div>
        </div>

        {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {loading ? <p className="py-10 text-center text-sm text-[#746b62]">Loading drafts…</p> : drafts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d9cbbb] bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#f8edf0] text-[#8a1e3b]"><FileClock size={22} /></div>
            <h2 className="mt-4 text-lg font-semibold text-[#302923]" style={{ fontFamily: "Source Serif 4, Georgia, serif" }}>No drafts found</h2>
            <p className="mt-1 text-sm text-[#746b62]">Your unfinished papers will be saved here.</p>
            <Link href="/create-paper" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#8a1e3b] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#74172f]"><Plus size={16} /> Start a paper</Link>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {drafts.map((draft) => (
              <article key={draft.id} className="overflow-hidden rounded-xl border border-[#e6dbce] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start gap-3 p-5">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#f8edf0] text-[#8a1e3b]"><FileClock size={19} /></div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold text-[#302923]">{draft.paperTitle || (draft.draftData?.paperTitle as string) || "Untitled draft"}</h2>
                    <p className="mt-1 text-xs text-[#746b62]">{[draft.draftData?.className, draft.draftData?.subjectName].filter(Boolean).join(" · ") || "Assessment draft"}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-[#746b62]">
                      {draft.draftData?.totalMarks != null && <span className="rounded-md bg-[#f7f3ee] px-2.5 py-1">{String(draft.draftData.totalMarks)} marks</span>}
                      {(draft.updatedAt || draft.createdAt) && <span className="rounded-md bg-[#f7f3ee] px-2.5 py-1">Updated {draft.updatedAt || draft.createdAt}</span>}
                      <span className="rounded-md bg-[#fbf1e6] px-2.5 py-1 text-[#8a5b26]">Draft</span>
                    </div>
                  </div>
                </div>
                <footer className="flex gap-2 border-t border-[#eee6de] bg-[#fdfbf8] px-5 py-3">
                  <button onClick={() => openDraft(draft)} className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-[#8a1e3b] px-3 text-xs font-semibold text-white hover:bg-[#74172f]"><Play size={14} /> Resume editing</button>
                  {user?.role === "admin" ? (
                    <button onClick={() => deleteDraft(draft.id)} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#ead7d5] bg-white px-3 text-xs font-semibold text-[#a33e42] hover:bg-[#fff3f2]"><Trash2 size={14} /> Delete</button>
                  ) : (
                    <button onClick={() => setError("Only admin can permanently delete drafts.")} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#ead7d5] bg-white px-3 text-xs font-semibold text-[#a33e42] hover:bg-[#fff3f2]"><Trash2 size={14} /> Archive</button>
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