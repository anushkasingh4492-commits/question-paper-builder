import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { ensureCoreSchema } from "@/lib/dbSchema";
import { getQuestions } from "@/lib/loader";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : String(value ?? "").trim();
}

function safeText(value: unknown): string {
  return clean(value)
    .replace(/\\/g, "/")
    .replace(/(?:[A-Za-z0-9_.-]+\/){2,}[A-Za-z0-9_.-]*/g, " ")
    .replace(/(?:\/[\w.-]+){2,}/g, " ")
    .replace(
      /\b[A-Za-z0-9_.-]+\.(?:json|csv|pdf|docx?|xlsx?|pptx?|txt|png|jpe?g|gif|webp)(?:\?[^\s]*)?\b/gi,
      " "
    )
    .replace(/\s{2,}/g, " ")
    .trim();
}

function normalizeBoard(value: unknown): string {
  const board = (value || "").toString().trim().toLowerCase();
  if (/maharashtra|msbshse/.test(board)) return "maharashtra board";
  if (board.includes("cbse")) return "cbse";
  return board;
}

function normalizeDifficulty(value: unknown): string {
  const v = (value || "").toString().trim().toLowerCase();
  if (v === "easy" || v === "accessible") return "Easy";
  if (v === "medium" || v === "moderate") return "Medium";
  if (v === "hard" || v === "challenging" || v === "higher order") return "Hard";
  return v;
}

function normalizeQuestionType(value: unknown): string {
  const v = (value || "").toString().trim().toLowerCase();
  if (v === "mcq" || v === "multiple choice") return "MCQ";
  if (v === "very short answer") return "Very Short Answer";
  if (v === "short answer") return "Short Answer";
  if (v === "long answer") return "Long Answer";
  if (v === "case study") return "Case Study";
  if (v.includes("assertion") || v.includes("reason")) return "Assertion-Reason";
  return v;
}

function normalizeClass(value: unknown): string {
  const text = clean(value)
    .toLowerCase()
    .replace(/^class\s*/, "");
  const digits = text.match(/\d+/);

  return digits ? digits[0] : text;
}

function courseKey(board: unknown, className: unknown, subject: unknown) {
  return [
    normalizeBoard(board),
    normalizeClass(className),
    clean(subject).toLowerCase(),
  ].join("::");
}

function displayClass(value: unknown): string | number {
  if (typeof value === "number") return value;
  return safeText(value);
}

function safeAsset(asset: any) {
  if (!asset || typeof asset !== "object") return null;

  const url = clean(asset.url ?? asset.src ?? asset.dataUrl);

  if (
    !/^https?:\/\//i.test(url) &&
    !/^\/assets\//i.test(url) &&
    !/^data:image\//i.test(url)
  ) {
    return null;
  }

  const alt = safeText(asset.alt ?? asset.alt_text ?? asset.caption);

  if (/[\\/]/.test(alt) || /\.(?:docx?|xlsx?|pdf|json|csv)/i.test(alt)) {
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
              text: safeText(option?.text ?? option?.value),
            }
      )
    : [];

  const assets = Array.isArray(q.assets)
    ? q.assets.map(safeAsset).filter(Boolean)
    : [];

  return {
    id: safeText(q.id),
    board: safeText(q.board ?? q.curriculum),
    curriculum: safeText(q.curriculum ?? q.board),
    class: displayClass(q.class),
    subject: safeText(q.subject),
    chapter: {
      number: displayClass(q.chapter?.number),
      title: safeText(q.chapter?.title),
    },
    stem: safeText(q.stem ?? q.question ?? q.text),
    answer: safeText(
      q.answer ??
        q.solution?.correct_answer ??
        q.solution?.final_answer ??
        q.solution?.answer
    ),
    marks: Number.isFinite(Number(q.marks)) ? Number(q.marks) : null,
    options,
    type: normalizeQuestionType(q.type ?? q.question_type),
    difficulty: normalizeDifficulty(q.difficulty),
    source_type: safeText(q.source_type ?? q.source),
    assets,
    figure_required: Boolean(q.figure_required),
    figure_count: Number(q.figure_count ?? assets.length) || 0,
    is_pyq: Boolean(q.is_pyq),
    pyq_year:
      typeof q.pyq_year === "number" ? q.pyq_year : safeText(q.pyq_year) || null,
    pyq_exam: safeText(q.pyq_exam),
    orQuestions: Array.isArray(q.orQuestions)
      ? q.orQuestions.map(safeQuestion)
      : [],
  };
}

function metadataItems(catalog: any[]) {
  const unique = new Map<string, any>();

  for (const question of catalog) {
    const item = {
      board: safeText(question.curriculum ?? question.board),
      class: displayClass(question.class),
      subject: safeText(question.subject),
      chapter: safeText(question.chapter?.title),
    };

    if (!item.board || !item.class || !item.subject || !item.chapter) continue;

    const key = [
      item.board,
      item.class,
      item.subject,
      item.chapter,
    ]
      .join("|")
      .toLowerCase();

    if (!unique.has(key)) unique.set(key, item);
  }

  return [...unique.values()];
}

function boundedInteger(value: string | null, fallback: number, max: number) {
  const parsed = Number.parseInt(value ?? "", 10);

  if (!Number.isFinite(parsed)) return fallback;

  return Math.min(max, Math.max(1, parsed));
}

function getTeacherSubscriptions(user: any): {
  boards: string[];
  classes: string[];
  subjects: string[];
} | null {
  if (!user || !user.subscriptions) return null;
  const subs = user.subscriptions;
  return {
    boards: Array.isArray(subs.boards) ? subs.boards : (typeof subs.boards === "string" ? [subs.boards] : []),
    classes: Array.isArray(subs.classes) ? subs.classes : (typeof subs.classes === "string" ? [subs.classes] : []),
    subjects: Array.isArray(subs.subjects) ? subs.subjects : (typeof subs.subjects === "string" ? [subs.subjects] : []),
  };
}

function teacherIncludesSubject(subs: {
  boards: string[];
  classes: string[];
  subjects: string[];
}, board: string, className: string, subject: string): boolean {
  const normalizedBoard = normalizeBoard(board);
  const normalizedClass = normalizeClass(className);
  const normalizedSubject = (subject || "").toLowerCase();

  // If no subscriptions, teacher has no access
  if (subs.boards.length === 0 && subs.classes.length === 0 && subs.subjects.length === 0) {
    return false;
  }

  // Check if this board/class/subject is in the teacher's subscriptions
  const boardMatch = subs.boards.length === 0 || subs.boards.includes(normalizedBoard);
  const classMatch = subs.classes.length === 0 || subs.classes.includes(normalizedClass);
  const subjectMatch = subs.subjects.length === 0 || subs.subjects.includes(normalizedSubject);

  return boardMatch && classMatch && subjectMatch;
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401, headers: NO_STORE }
      );
    }

    await ensureCoreSchema();

    const catalog = getQuestions() as any[];
    const params = request.nextUrl.searchParams;

    if (params.get("metadata") === "true") {
      const items = metadataItems(catalog);

      // For metadata, return all catalog items but teacher will filter based on subscription
      return NextResponse.json(
        {
          success: true,
          catalog: items,
          questions: items.map((item) => ({
            board: item.board,
            curriculum: item.board,
            class: item.class,
            subject: item.subject,
            chapter: { title: item.chapter },
          })),
        },
        { headers: NO_STORE }
      );
    }

    const board = clean(params.get("board"));
    const studentClass = clean(params.get("class"));
    const subject = clean(params.get("subject"));

    if (!board || !studentClass || !subject) {
      return NextResponse.json(
        {
          success: false,
          message: "Board, class and subject are required.",
        },
        { status: 400, headers: NO_STORE }
      );
    }

    // Get teacher's subscriptions from AppUser
    const subscriptionResult = await pool.query(
      `SELECT "subscriptions" FROM public."AppUser" WHERE "id" = $1 LIMIT 1`,
      [user.id]
    );

    if (subscriptionResult.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Teacher subscription not found.",
        },
        { status: 404, headers: NO_STORE }
      );
    }

    const subs = getTeacherSubscriptions(subscriptionResult.rows[0]);

    if (!subs) {
      return NextResponse.json(
        {
          success: false,
          message: "Teacher has no course subscriptions.",
        },
        { status: 403, headers: NO_STORE }
      );
    }

    // Check if teacher has access to this board/class/subject
    if (!teacherIncludesSubject(subs, board, studentClass, subject)) {
      return NextResponse.json(
        {
          success: false,
          message: "Your subscription does not include this board, class, or subject.",
        },
        { status: 403, headers: NO_STORE }
      );
    }

    const marksFilter = clean(params.get("marks"));
    const singleChapter = clean(params.get("chapter"));
    const manyChapters = clean(params.get("chapters"));
    const chapterValues = manyChapters
      ? manyChapters.split(",")
      : singleChapter
        ? [singleChapter]
        : [];
    const chapters = new Set(
      chapterValues.map((chapter) => clean(chapter).toLowerCase()).filter(Boolean)
    );
    const targetKey = courseKey(board, studentClass, subject);

    const matches = catalog.filter((question) => {
      if (
        courseKey(
          question.curriculum ?? question.board,
          question.class,
          question.subject
        ) !== targetKey
      ) {
        return false;
      }

      if (
        marksFilter &&
        String(Number(question.marks ?? question.mark ?? 1)) !== marksFilter
      ) {
        return false;
      }

      if (chapters.size === 0) return true;

      return chapters.has(clean(question.chapter?.title).toLowerCase());
    });

    const total = matches.length;
    const page = boundedInteger(params.get("page"), 1, Number.MAX_SAFE_INTEGER);
    const pageSize = boundedInteger(params.get("pageSize"), 25, 100);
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
      { headers: NO_STORE }
    );
  } catch (error) {
    console.error("QUESTIONS API ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch questions." },
      { status: 500, headers: NO_STORE }
    );
  }
}
