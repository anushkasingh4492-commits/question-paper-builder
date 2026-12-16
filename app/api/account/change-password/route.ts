import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";

export async function POST(request: Request) {
  try {
    const session = await requireUser();
    if (!session) return NextResponse.json({ success: false, message: "Authentication required." }, { status: 401 });
    const body = await request.json();
    const userId = String(body.userId || "").trim();
    const currentPassword = String(body.currentPassword || "").trim();
    const newPassword = String(body.newPassword || "").trim();

    if (!userId || session.id !== userId || !currentPassword || !newPassword) {
      return NextResponse.json(
        {
          success: false,
          message: "Current password and new password are required.",
        },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: "New password must be at least 6 characters.",
        },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `
      SELECT "id", "password"
      FROM "AppUser"
      WHERE "id" = $1
      LIMIT 1
      `,
      [userId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "User account not found.",
        },
        { status: 404 }
      );
    }

    const passwordCheck = await verifyPassword(currentPassword, String(result.rows[0].password || ""));
    if (!passwordCheck.valid) {
      return NextResponse.json(
        {
          success: false,
          message: "Current password is incorrect.",
        },
        { status: 401 }
      );
    }

    await pool.query(
      `
      UPDATE "AppUser"
      SET "password" = $1
      WHERE "id" = $2
      `,
      [await hashPassword(newPassword), userId]
    );

    return NextResponse.json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    console.error("CHANGE PASSWORD ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to change password.",
      },
      { status: 500 }
    );
  }
}
