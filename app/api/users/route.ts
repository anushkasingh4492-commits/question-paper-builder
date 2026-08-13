import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    const result = await pool.query(`
      SELECT
        "id",
        "name",
        "instituteCode",
        "role",
        "createdAt"
      FROM "AppUser"
      ORDER BY "createdAt" DESC
    `);

    return NextResponse.json({
      success: true,
      users: result.rows,
    });
  } catch (error) {
    console.error("USERS FETCH ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch users.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = String(body.name || "").trim();
    const instituteCode = String(
      body.instituteCode || ""
    ).trim();
    const password = String(body.password || "").trim();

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

    const id = crypto.randomUUID();

    const result = await pool.query(
      `
      INSERT INTO "AppUser"
        ("id", "name", "instituteCode", "password", "role")
      VALUES
        ($1, $2, $3, $4, 'user')
      RETURNING
        "id",
        "name",
        "instituteCode",
        "role",
        "createdAt"
      `,
      [
        id,
        name,
        instituteCode,
        password,
      ]
    );

    return NextResponse.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error: any) {
    console.error("USER CREATE ERROR:", error);

    if (error.code === "23505") {
      return NextResponse.json(
        {
          success: false,
          message:
            "That institute code is already in use.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create user.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } =
      new URL(request.url);

    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "User ID is required.",
        },
        { status: 400 }
      );
    }

    await pool.query(
      `
      DELETE FROM "AppUser"
      WHERE "id" = $1
      `,
      [id]
    );

    return NextResponse.json({
      success: true,
      message: "User deleted successfully.",
    });
  } catch (error) {
    console.error("USER DELETE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete user.",
      },
      { status: 500 }
    );
  }
}
