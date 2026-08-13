import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = String(body.name || "").trim();
    const instituteCode = String(
      body.instituteCode || ""
    ).trim();
    const password = String(
      body.password || ""
    ).trim();

    if (!name || !instituteCode || !password) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Name, institute code and password are required.",
        },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `
      SELECT
        "id",
        "name",
        "instituteCode",
        "password",
        "role"
      FROM "AppUser"
      WHERE LOWER("name") = LOWER($1)
        AND LOWER("instituteCode") = LOWER($2)
      LIMIT 1
      `,
      [
        name,
        instituteCode,
      ]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Invalid name or institute code.",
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

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        instituteCode:
          user.instituteCode,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(
      "LOGIN DATABASE ERROR:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Login failed. Please try again.",
      },
      { status: 500 }
    );
  }
}
