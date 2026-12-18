import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ensureCoreSchema } from "@/lib/dbSchema";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ success: false, message: "Authentication required." }, { status: 401 });
    if (!process.env.DATABASE_URL?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message:
            "The database is not configured. Set DATABASE_URL on the server and restart the app.",
        },
        { status: 503 }
      );
    }

    await ensureCoreSchema();

    const body = await request.json();

    const {
      id, title,
      paperData,
    } = body;

    if (!id || !title || !paperData) {
      return NextResponse.json(
        {
          success: false,
          message: "Missing required paper information.",
        },
        { status: 400 }
      );
    }

    const saved = await pool.query(
      `
      INSERT INTO "Paper"
        ("id", "title", "createdBy", "instituteCode", "paperData")
      VALUES
        ($1, $2, $3, $4, $5::jsonb)
      ON CONFLICT ("id")
      DO UPDATE SET
        "title" = EXCLUDED."title",
        "createdBy" = EXCLUDED."createdBy",
        "instituteCode" = EXCLUDED."instituteCode",
        "paperData" = EXCLUDED."paperData",
        "updatedAt" = NOW()
      WHERE "Paper"."instituteCode" = $4
      `,
      [
        String(id),
        String(title),
        user.name,
        user.instituteCode,
        JSON.stringify(paperData),
      ]
    );
    if (saved.rowCount === 0) return NextResponse.json({ success: false, message: "This paper belongs to another institute and cannot be changed." }, { status: 403 });

    return NextResponse.json({
      success: true,
      message: "Paper saved successfully.",
    });
  } catch (error) {
    console.error("PAPER SAVE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to save paper.",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ success: false, message: "Authentication required." }, { status: 401 });
    if (!process.env.DATABASE_URL?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message:
            "The database is not configured. Set DATABASE_URL on the server and restart the app.",
        },
        { status: 503 }
      );
    }

    await ensureCoreSchema();

    const result = await pool.query(`
      SELECT
        "id",
        "title",
        "createdAt",
        "createdBy",
        "instituteCode",
        "paperData"
      FROM "Paper"
      ${user.role === "admin" ? "" : 'WHERE "instituteCode" = $1'}
      ORDER BY "createdAt" DESC
    `, user.role === "admin" ? [] : [user.instituteCode]);

    return NextResponse.json({
      success: true,
      papers: result.rows,
    });
  } catch (error) {
    console.error("PAPER FETCH ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch papers.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ success: false, message: "Authentication required." }, { status: 401 });
  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json(
      { success: false, message: "The database is not configured. Set DATABASE_URL on the server and restart the app." },
      { status: 503 }
    );
  }
  try {
    await ensureCoreSchema();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ success: false, message: "Paper ID is required." }, { status: 400 });
    const result = user.role === "admin"
      ? await pool.query(`DELETE FROM "Paper" WHERE "id" = $1`, [id])
      : await pool.query(`DELETE FROM "Paper" WHERE "id" = $1 AND "instituteCode" = $2`, [id, user.instituteCode]);
    if (!result.rowCount) return NextResponse.json({ success: false, message: "Paper not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PAPER DELETE ERROR:", error);
    return NextResponse.json({ success: false, message: "Paper could not be deleted." }, { status: 500 });
  }
}
