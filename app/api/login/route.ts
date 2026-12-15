import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { ensureAppUserSchema } from "@/lib/userSchema";
import { createSessionToken, sessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    await ensureAppUserSchema();

    const body = await request.json();

    const email = String(body.email || "").trim().toLowerCase();
    const instituteCode = String(body.instituteCode || "").trim();
    const password = String(body.password || "").trim();

    if (!email || !instituteCode || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Email address, institute code and password are required.",
        },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `
      SELECT
        "id",
        "name",
        "email",
        "instituteCode",
        "password",
        "role"
      FROM "AppUser"
      WHERE LOWER("email") = LOWER($1)
        AND LOWER("instituteCode") = LOWER($2)
      LIMIT 1
      `,
      [email, instituteCode]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email address or institute code.",
        },
        { status: 401 }
      );
    }

    const user = result.rows[0];

    if (user.password !== password) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid password.",
        },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        instituteCode: user.instituteCode,
        role: user.role,
      },
    });
    response.cookies.set(sessionCookie(createSessionToken({
      id: user.id, name: user.name, email: user.email, instituteCode: user.instituteCode, role: user.role,
    })));
    return response;
  } catch (error) {
    console.error("LOGIN DATABASE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Login failed. Please try again.",
      },
      { status: 500 }
    );
  }
}
