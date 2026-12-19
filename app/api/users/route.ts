import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { ensureCoreSchema } from "@/lib/dbSchema";
import { requireUser } from "@/lib/auth";
import { hashPassword } from "@/lib/password";

const BOARD_NAMES = ["CBSE", "ICSE", "MHTCET"];
const CLASS_LABELS = ["Class 8", "Class 9", "Class 10", "Class 11", "Class 12"];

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
        "createdAt",
        "subscriptions"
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

    const boards = Array.isArray(body.boards) ? body.boards : [];
    const classes = Array.isArray(body.classes) ? body.classes : [];
    const subjects = Array.isArray(body.subjects) ? body.subjects : [];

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

    const subscriptionsJson = JSON.stringify({
      boards,
      classes,
      subjects,
    });

    const result = await pool.query(
      `
      INSERT INTO "AppUser"
        ("id", "name", "email", "instituteCode", "password", "role", "subscriptions")
      VALUES
        ($1, $2, $3, $4, $5, 'user', $6::jsonb)
      RETURNING
        "id",
        "name",
        "email",
        "instituteCode",
        "role",
        "subscriptions",
        "createdAt"
      `,
      [id, name, email, instituteCode, await hashPassword(password), subscriptionsJson]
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
    const boards = body.boards;
    const classes = body.classes;
    const subjects = body.subjects;

    if (!id || !email) {
      return NextResponse.json(
        {
          success: false,
          message: "User ID and email address are required.",
        },
        { status: 400 }
      );
    }

    const updateFields: string[] = ['"email" = $1'];
    const params: any[] = [email];
    let paramCount = 1;

    if (boards && Array.isArray(boards)) {
      paramCount++;
      updateFields.push(`"subscriptions"->>'boards' = $${paramCount}`);
      params.push(JSON.stringify(boards));
    }
    if (classes && Array.isArray(classes)) {
      paramCount++;
      updateFields.push(`"subscriptions"->>'classes' = $${paramCount}`);
      params.push(JSON.stringify(classes));
    }
    if (subjects && Array.isArray(subjects)) {
      paramCount++;
      updateFields.push(`"subscriptions"->>'subjects' = $${paramCount}`);
      params.push(JSON.stringify(subjects));
    }

    paramCount++;
    updateFields.push(`"id" = $${paramCount}`);
    params.push(id);

    const result = await pool.query(
      `
      UPDATE "AppUser"
      SET ${updateFields.join(", ")}
      WHERE "id" = $${paramCount + 1}
      RETURNING "id", "name", "email", "instituteCode", "role", "subscriptions", "createdAt"
      `,
      [...params, id]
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

    // Protect the master-admin account from deletion
    if (id === "master-admin") {
      return NextResponse.json(
        {
          success: false,
          message: "Cannot delete the master-admin account.",
        },
        { status: 403 }
      );
    }

    // Delete related UserSession rows first, then delete the user
    await pool.query(`
      DELETE FROM public."UserSession" WHERE "userId" = $1
    `, [id]);

    const result = await pool.query(`
      DELETE FROM public."AppUser"
      WHERE "id" = $1
    `, [id]);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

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