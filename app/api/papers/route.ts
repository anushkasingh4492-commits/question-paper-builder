import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function POST(request: Request) {
  try {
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

    const body = await request.json();

    const {
      id,
      title,
      createdBy,
      instituteCode,
      paperData,
    } = body;

    if (!id || !title || !createdBy || !instituteCode || !paperData) {
      return NextResponse.json(
        {
          success: false,
          message: "Missing required paper information.",
        },
        { status: 400 }
      );
    }

    await pool.query(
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
        "paperData" = EXCLUDED."paperData"
      `,
      [
        String(id),
        String(title),
        String(createdBy),
        String(instituteCode),
        JSON.stringify(paperData),
      ]
    );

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

    const result = await pool.query(`
      SELECT
        "id",
        "title",
        "createdAt",
        "createdBy",
        "instituteCode",
        "paperData"
      FROM "Paper"
      ORDER BY "createdAt" DESC
    `);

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
