import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ensureDraftSchema } from "@/lib/dbSchema";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ success: false, message: "Authentication required." }, { status: 401 });
  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json({ success: false, message: "The database is not configured. Set DATABASE_URL on the server and restart the app." }, { status: 503 });
  }
  try {
    await ensureDraftSchema();
    const result = await pool.query(
      `SELECT "id", "title", "draftData", "createdAt", "updatedAt" FROM "PaperDraft"
       WHERE "instituteCode" = $1 ORDER BY "updatedAt" DESC`,
      [user.instituteCode]
    );
    return NextResponse.json({ success: true, drafts: result.rows });
  } catch (error) {
    console.error("DRAFT FETCH ERROR:", error);
    return NextResponse.json({ success: false, message: "Unable to load drafts from the database." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ success: false, message: "Authentication required." }, { status: 401 });
  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json({ success: false, message: "The database is not configured. Set DATABASE_URL on the server and restart the app." }, { status: 503 });
  }
  try {
    await ensureDraftSchema();
    const body = await request.json();
    const draftData = body.draftData ?? body;
    const id = String(body.id || crypto.randomUUID());
    const title = String(body.title || draftData.paperTitle || draftData.examName || "Untitled draft").slice(0, 240);
    const saved = await pool.query(
      `INSERT INTO "PaperDraft" ("id", "title", "createdBy", "instituteCode", "draftData")
       VALUES ($1, $2, $3, $4, $5::jsonb)
       ON CONFLICT ("id") DO UPDATE SET "title" = EXCLUDED."title", "draftData" = EXCLUDED."draftData", "updatedAt" = NOW()
       WHERE "PaperDraft"."instituteCode" = $4`,
      [id, title, user.name, user.instituteCode, JSON.stringify(draftData)]
    );
    if (saved.rowCount === 0) return NextResponse.json({ success: false, message: "This draft belongs to another institute and cannot be changed." }, { status: 403 });
    return NextResponse.json({ success: true, id, message: "Draft saved." });
  } catch (error) {
    console.error("DRAFT SAVE ERROR:", error);
    return NextResponse.json({ success: false, message: "Draft could not be saved. Please try again." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ success: false, message: "Authentication required." }, { status: 401 });
  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json({ success: false, message: "The database is not configured. Set DATABASE_URL on the server and restart the app." }, { status: 503 });
  }
  try {
    await ensureDraftSchema();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ success: false, message: "Draft ID is required." }, { status: 400 });
    await pool.query(`DELETE FROM "PaperDraft" WHERE "id" = $1 AND "instituteCode" = $2`, [id, user.instituteCode]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DRAFT DELETE ERROR:", error);
    return NextResponse.json({ success: false, message: "Draft could not be deleted." }, { status: 500 });
  }
}
