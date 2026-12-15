import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getQuestions } from "@/lib/loader";

export async function GET(request: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ success: false, message: "Authentication required." }, { status: 401 });
  const p = request.nextUrl.searchParams;
  if (p.get("metadata") === "true") {
    const catalog = (getQuestions() as any[]).map((q) => ({ curriculum: q.curriculum, class: q.class, subject: q.subject, chapter: { title: q.chapter?.title || "" } }));
    return NextResponse.json({ success: true, questions: catalog });
  }
  const board = p.get("board") || ""; const studentClass = p.get("class") || ""; const subject = p.get("subject") || "";
  const chapters = new Set((p.get("chapters") || "").split(",").filter(Boolean));
  const page = Math.max(1, Number(p.get("page") || 1)); const pageSize = Math.min(100, Math.max(1, Number(p.get("pageSize") || 50)));
  const matches = (getQuestions() as any[]).filter((q) =>
    (!board || q.curriculum === board) && (!studentClass || Number(q.class) === Number(studentClass)) &&
    (!subject || q.subject === subject) && (!chapters.size || chapters.has(q.chapter?.title))
  );
  const start = (page - 1) * pageSize;
  return NextResponse.json({ success: true, total: matches.length, questions: matches.slice(start, start + pageSize) });
}
