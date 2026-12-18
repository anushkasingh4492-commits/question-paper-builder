import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { ensureCoreSchema } from "@/lib/dbSchema";
import { requireUser } from "@/lib/auth";
import { hashPassword } from "@/lib/password";

export async function GET() {
  try {
    if (!(await requireUser("admin"))) return NextResponse.json({ success: false, message: "Administrator access required." }, { status: 403 });
    await ensureCoreSchema();

    const result = await pool.query(`
      SELECT
        "id",
        "name",
        "email",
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
    if (!(await requireUser("admin"))) return NextResponse.json({ success: false, message: "Administrator access required." }, { status: 403 });
    await ensureCoreSchema();

    const body = await request.json();

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const instituteCode = String(body.instituteCode || "").trim();
    const password = String(body.password || "").trim();

    if (!name || !email || !instituteCode || !password) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Name, email address, institute code and password are required.",
        },
        { status: 400 }
      );
    }

    const duplicate = await pool.query(
      `
      SELECT "id"
      FROM "AppUser"
      WHERE LOWER("email") = LOWER($1)
        OR LOWER("instituteCode") = LOWER($2)
      LIMIT 1
      `,
      [email, instituteCode]
    );

    if (duplicate.rowCount) {
      return NextResponse.json(
        {
          success: false,
          message: "That email address or institute code is already in use.",
        },
        { status: 409 }
      );
    }

    const id = crypto.randomUUID();

    const result = await pool.query(
      `
      INSERT INTO "AppUser"
        ("id", "name", "email", "instituteCode", "password", "role")
      VALUES
        ($1, $2, $3, $4, $5, 'user')
      RETURNING
        "id",
        "name",
        "email",
        "instituteCode",
        "role",
        "createdAt"
      `,
      [id, name, email, instituteCode, await hashPassword(password)]
    );

    return NextResponse.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("USER CREATE ERROR:", error);

    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";

    if (code === "23505") {
      return NextResponse.json(
        {
          success: false,
          message: "That email address or institute code is already in use.",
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

export async function PATCH(request: Request) {
  try {
    if (!(await requireUser("admin"))) return NextResponse.json({ success: false, message: "Administrator access required." }, { status: 403 });
    await ensureCoreSchema();

    const body = await request.json();
    const id = String(body.id || "").trim();
    const email = String(body.email || "").trim().toLowerCase();

    if (!id || !email) {
      return NextResponse.json(
        {
          success: false,
          message: "User ID and email address are required.",
        },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `
      UPDATE "AppUser"
      SET "email" = $1
      WHERE "id" = $2
      RETURNING "id", "name", "email", "instituteCode", "role", "createdAt"
      `,
      [email, id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("USER UPDATE ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update user." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    if (!(await requireUser("admin"))) return NextResponse.json({ success: false, message: "Administrator access required." }, { status: 403 });
    await ensureCoreSchema();
    const { searchParams } = new URL(request.url);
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
