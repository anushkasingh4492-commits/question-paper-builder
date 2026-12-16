import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { getQuestions } from "@/lib/loader";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : String(value ?? "").trim();
}

function normalizeBoard(value: unknown): string {
  const board = clean(value).toLowerCase();

  if (/maharashtra|msbshse/.test(board)) return "maharashtra board";
  if (board === "cbse") return "cbse";

  return board;
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = await request.json();
    const selections = body?.selectedCourses;

    if (!Array.isArray(selections) || selections.length === 0 || selections.length > 100) {
      return NextResponse.json(
        { success: false, message: "Select between 1 and 100 subjects." },
        { status: 400 }
      );
    }

    const catalog = getQuestions() as any[];
    const validated = new Map<string, { board: string; className: string; subject: string }>();

    for (const selection of selections) {
      if (typeof selection !== "string") continue;

      const parts = selection.split("::");
      if (parts.length !== 3) continue;

      const [board, className, subject] = parts.map(clean);
      if (!board || !className || !subject) continue;

      const exists = catalog.some((q) =>
        normalizeBoard(q.curriculum || q.board) === normalizeBoard(board) &&
        clean(q.class).toLowerCase() === className.toLowerCase() &&
        clean(q.subject).toLowerCase() === subject.toLowerCase()
      );

      if (!exists) {
        return NextResponse.json(
          { success: false, message: `Invalid subject selection: ${subject}.` },
          { status: 400 }
        );
      }

      const key = `${normalizeBoard(board)}::${className.toLowerCase()}::${subject.toLowerCase()}`;
      validated.set(key, { board, className, subject });
    }

    if (validated.size === 0) {
      return NextResponse.json(
        { success: false, message: "No valid subject selections were supplied." },
        { status: 400 }
      );
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      for (const item of validated.values()) {
        await client.query(
          `
          INSERT INTO public."UserSubscription"
            ("id", "userId", "board", "class", "subject", "createdBy")
          VALUES ($1, $2, $3, $4, $5, $2)
          ON CONFLICT ("userId", "board", "class", "subject") DO NOTHING
          `,
          [randomUUID(), user.id, item.board, item.className, item.subject]
        );
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    return NextResponse.json(
      { success: true, saved: validated.size },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("SUBSCRIPTION SAVE ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Failed to save subscriptions." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
