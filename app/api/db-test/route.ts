import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function GET() {
  try {
    if (!(await requireUser("admin"))) return NextResponse.json({ success: false, message: "Administrator access required." }, { status: 403 });
    const result = await pool.query(
      "select now() as time"
    );

    return NextResponse.json({
      success: true,
      message: "Database connected successfully",
      time: result.rows[0].time,
    });
  } catch (error) {
    console.error("DATABASE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Database connection failed",
      },
      { status: 500 }
    );
  }
}
