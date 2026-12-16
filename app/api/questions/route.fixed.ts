import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { getQuestions } from "@/lib/loader";

export const dynamic = "force-dynamic";

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : String(value ?? "").trim();
}

// Strip dataset filenames and directory paths before text reaches the browser.
function safeText(value: unknown): string {
  return clean(value)
    .replace(
      /(?:[A-Za-z0-9_. -]+[\\/])+[A-Za-z0-9_. -]+\.[A-Za-z0-9]{2,8}(?:\?[^\s]*)?/g,
      ""
    )
    .replace(
      /\b[A-Za-z0-9_. -]+\.(?:docx?|xlsx?|pdf|json|csv|pptx?|txt)(?:\?[^\s]*)?\b/gi,
      ""
    )
    .replace(/\s{2,}/g, " ")
    .trim();
}

function normalizeBoard(value: unknown): string {
  const board = clean(value).toLowerCase();

  if (/maharashtra|msbshse/.test(board)) return "maharashtra board";
  if (board.includes("cbse")) return "cbse";

  return board;
}

function courseKey(board: unknown, className: unknown, subject: unknown) {
  return [
    normalizeBoard(board),
    clean(className).toLowerCase(),
    clean(subject).toLowerCase(),
  ].join("::");
}

function safeAsset(asset: any) {
  if (!asset || typeof asset !== "object") return null;

  const url = clean(asset.url || asset.src);

  if (!/^https?:\/\//i.test(url)) return null;

  const alt = safeText(asset.alt || asset.caption);

  // Do not expose internal file paths in asset descriptions.
  if (
    /[\\/]/.test(alt) ||
    /\.(docx?|xlsx?|pdf|json|csv)(?:$|\?)/i.test(alt)
  ) {
    return { url, alt: "" };
  }

  return { url, alt };
}

function safeQuestion(q: any): any {
  const options = Array.isArray(q.options)
    ? q.options.map((option: any) =>
        typeof option === "string"
          ? safeText(option)
          : {
              id: safeText(option?.id),
              text: safeText(option?.text || option?.value),
            }
      )
    : [];

  const assets = Array.isArray(q.assets)
    ? q.assets.map(safeAsset).filter(Boolean)
    : [];

  return {
    id: clean(q.id),
    board: safeText(q.board || q.curriculum),
    curriculum: safeText(q.curriculum || q.board),
    class: q.class,
    subject: safeText(q.subject),
    chapter: {
      number: q.chapter?.number ?? null,
      title: safeText(q.chapter?.title),
    },
    stem: safeText(q.stem || q.question || q.text),
    marks: q.marks ?? null,
    options,
    type: safeText(q.type || q.question_type),
    difficulty: safeText(q.difficulty),
    assets,
    figure_required: Boolean(q.figure_required),
    figure_count: Number(q.figure_count || assets.length),
    is_pyq: Boolean(q.is_pyq),
    pyq_year: q.pyq_year ?? null,
    pyq_exam: safeText(q.pyq_exam),
    orQuestions: Array.isArray(q.orQuestions)
      ? q.orQuestions.map(safeQuestion)
      : [],
  };
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const catalog = getQuestions() as any[];
    const params = request.nextUrl.searchParams;

    // Authenticated users may see course/chapter names to choose a subscription.
    // This response contains metadata only, never question content.
    if (params.get("metadata") === "true") {
      const unique = new Map<string, any>();

      for (const q of catalog) {
        const item = {
          board: safeText(q.curriculum || q.board),
          class: q.class,
          subject: safeText(q.subject),
          chapter: safeText(q.chapter?.title),
        };

        const key = [
          item.board,
          item.class,
          item.subject,
          item.chapter,
        ].join("|").toLowerCase();

        if (item.board && item.subject && item.chapter && !unique.has(key)) {
          unique.set(key, item);
        }
      }

      return NextResponse.json(
        { success: true, catalog: [...unique.values()] },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const board = params.get("board") || "";
    const studentClass = params.get("class") || "";
    const subject = params.get("subject") || "";
    const chapter = (params.get("chapter") || "").trim().toLowerCase();

    if (!board.trim() || !studentClass.trim() || !subject.trim()) {
      return NextResponse.json(
        { success: false, message: "Board, class and subject are required." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    // Fetch this user's subscriptions only for question-content requests.
    const subscriptionResult = await pool.query(
      `SELECT "board", "class", "subject"
       FROM public."UserSubscription"
       WHERE "userId" = $1`,
      [user.id]
    );

    const allowed = new Set(
      subscriptionResult.rows.map((row: any) =>
        courseKey(row.board, row.class, row.subject)
      )
    );

    // Never return question content unless the exact course is subscribed.
    if (!allowed.has(courseKey(board, studentClass, subject))) {
      return NextResponse.json(
        { success: false, message: "Your subscription does not include this subject." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const matches = catalog.filter((q) => {
      const matchesCourse =
        courseKey(q.curriculum || q.board, q.class, q.subject) ===
        courseKey(board, studentClass, subject);

      const matchesChapter =
        !chapter ||
        clean(q.chapter?.title).toLowerCase() === chapter;

      return matchesCourse && matchesChapter;
    });

    const total = matches.length;
    const requestedPage = Number.parseInt(params.get("page") || "1", 10);
    const page = Number.isFinite(requestedPage)
      ? Math.max(1, requestedPage)
      : 1;

    const requestedSize = Number.parseInt(params.get("pageSize") || "25", 10);
    const pageSize = Number.isFinite(requestedSize)
      ? Math.min(25, Math.max(1, requestedSize))
      : 25;

    const totalPages = Math.ceil(total / pageSize);
    const start = (page - 1) * pageSize;

    return NextResponse.json(
      {
        success: true,
        total,
        page,
        pageSize,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
        questions: matches.slice(start, start + pageSize).map(safeQuestion),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("QUESTIONS API ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch questions." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}