import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ensureCoreSchema } from "@/lib/dbSchema";

const FINALIZED_STATUS = "finalized";
const ARCHIVED_STATUS = "archived";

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
      status,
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

    const effectiveStatus = user.role === "admin" || !status ? (status || "draft") : user.subscriptions?.boards?.length ? "draft" : "draft";

    const saved = await pool.query(
      `
      INSERT INTO "Paper"
        ("id", "title", "createdBy", "instituteCode", "paperData", "status")
      VALUES
        ($1, $2, $3, $4, $5::jsonb, $6)
      ON CONFLICT ("id")
      DO UPDATE SET
        "title" = EXCLUDED."title",
        "createdBy" = EXCLUDED."createdBy",
        "instituteCode" = EXCLUDED."instituteCode",
        "paperData" = EXCLUDED."paperData",
        "status" = EXCLUDED."status",
        "updatedAt" = NOW()
      WHERE "Paper"."instituteCode" = $4
        AND (EXISTS (SELECT 1 FROM "AppUser" u WHERE u."id" = $3 OR u."role" = 'admin')
         OR $6 = 'finalized')
      RETURNING "status"
      `,
      [
        String(id),
        String(title),
        user.id,
        user.instituteCode,
        JSON.stringify(paperData),
        effectiveStatus,
      ]
    );
    if (saved.rowCount === 0) return NextResponse.json({ success: false, message: "This paper belongs to another institute and cannot be changed." }, { status: 403 });

    return NextResponse.json({
      success: true,
      message: "Paper saved successfully.",
      status: saved.rows[0]?.status || "draft",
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
        "paperData",
        "status"
      FROM "Paper"
      ${user.role === "admin" ? "" : 'WHERE "instituteCode" = $1 AND "status" != $2'}
      ORDER BY "createdAt" DESC
    `, user.role === "admin" ? [] : [user.instituteCode, ARCHIVED_STATUS]);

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

    if (user.role === "admin") {
      const result = await pool.query(`DELETE FROM "Paper" WHERE "id" = $1`, [id]);
      if (!result.rowCount) return NextResponse.json({ success: false, message: "Paper not found." }, { status: 404 });
      return NextResponse.json({ success: true });
    } else {
      // Non-admin: perform soft-archive instead of hard delete
      const result = await pool.query(
        `UPDATE "Paper" SET "status" = $1 WHERE "id" = $2 AND "instituteCode" = $3`,
        [ARCHIVED_STATUS, id, user.instituteCode]
      );
      if (!result.rowCount) return NextResponse.json({ success: false, message: "Paper not found." }, { status: 404 });
      return NextResponse.json({ success: true, archived: true });
    }
  } catch (error) {
    console.error("PAPER DELETE ERROR:", error);
    return NextResponse.json({ success: false, message: "Paper could not be deleted." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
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
    const id = String(body.id || "").trim();
    const status = String(body.status || "").trim();

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Paper ID is required." },
        { status: 400 }
      );
    }

    // Only admin can finalize/unfinalize or archive/unarchive any paper
    // Non-admin can only set status to archived on their own papers
    const isAdmin = user.role === "admin";
    const isOwnPaper = user.instituteCode ? true : false; // will be checked in query

    if (status === FINALIZED_STATUS) {
      if (!isAdmin) {
        return NextResponse.json(
          { success: false, message: "Only admin can finalize papers." },
          { status: 403 }
        );
      }
      // Admin can finalize any paper
      const result = await pool.query(
        `UPDATE "Paper" SET "status" = $1 WHERE "id" = $2 RETURNING "status"`,
        [FINALIZED_STATUS, id]
      );
      if (!result.rowCount) return NextResponse.json({ success: false, message: "Paper not found." }, { status: 404 });
      return NextResponse.json({ success: true, status: result.rows[0].status });
    }

    // For non-admin archiving their own papers
    if (status === ARCHIVED_STATUS) {
      if (isAdmin) {
        const result = await pool.query(
          `UPDATE "Paper" SET "status" = $1 WHERE "id" = $2 RETURNING "status"`,
          [ARCHIVED_STATUS, id]
        );
        if (!result.rowCount) return NextResponse.json({ success: false, message: "Paper not found." }, { status: 404 });
        return NextResponse.json({ success: true, status: result.rows[0].status });
      } else {
        // Non-admin can only archive their own papers
        const result = await pool.query(
          `UPDATE "Paper" SET "status" = $1 WHERE "id" = $2 AND "instituteCode" = $3 RETURNING "status"`,
          [ARCHIVED_STATUS, id, user.instituteCode]
        );
        if (!result.rowCount) return NextResponse.json({ success: false, message: "Paper not found or not accessible." }, { status: 404 });
        return NextResponse.json({ success: true, status: result.rows[0].status });
      }
    }

    // Default: update basic fields for admin
    if (isAdmin) {
      const result = await pool.query(
        `UPDATE "Paper" SET "status" = $1 WHERE "id" = $2 RETURNING "status"`,
        [status, id]
      );
      if (!result.rowCount) return NextResponse.json({ success: false, message: "Paper not found." }, { status: 404 });
      return NextResponse.json({ success: true, status: result.rows[0].status });
    }

    return NextResponse.json(
      { success: false, message: "Status update not permitted for this user." },
      { status: 403 }
    );
  } catch (error) {
    console.error("PAPER PATCH ERROR:", error);
    return NextResponse.json({ success: false, message: "Failed to update paper status." }, { status: 500 });
  }
}
