import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { ensureCoreSchema } from "@/lib/dbSchema";
import { createSession, sessionCookie, type SessionUser } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";

const MASTER_ADMIN_EMAIL = "admin@papertree.com";
const MASTER_INSTITUTE_CODE = "PAPERTREE-MASTER-2026";
const MASTER_ADMIN_PASSWORD = "papertree-admin-2026";

export async function POST(request: Request) {
  try {
    await ensureCoreSchema();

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

    // Check if this is the master admin login
    const isMasterAdmin = email === MASTER_ADMIN_EMAIL && instituteCode === MASTER_INSTITUTE_CODE;

    if (isMasterAdmin && password === MASTER_ADMIN_PASSWORD) {
      // Master admin login - ensure user row exists in AppUser first
      await pool.query(`
        INSERT INTO public."AppUser" ("id", "name", "email", "instituteCode", "password", "role", "subscriptions", "createdAt")
        VALUES ('master-admin', 'Master Admin', 'admin@papertree.com', 'PAPERTREE-MASTER-2026', '', 'admin', '{}'::jsonb, NOW())
        ON CONFLICT ("id") DO UPDATE SET
          "name" = EXCLUDED."name",
          "email" = EXCLUDED."email",
          "instituteCode" = EXCLUDED."instituteCode",
          "password" = EXCLUDED."password",
          "role" = EXCLUDED."role",
          "subscriptions" = EXCLUDED."subscriptions",
          "createdAt" = EXCLUDED."createdAt"
      `);
      // Master admin login - create session with admin role
      const userId = "master-admin";
      const response = NextResponse.json({
        success: true,
        user: {
          id: userId,
          name: "Master Admin",
          email: MASTER_ADMIN_EMAIL,
          instituteCode: MASTER_INSTITUTE_CODE,
          role: "admin",
          subscriptions: {
            boards: ["CBSE", "ICSE", "Maharashtra Board (MSBSHSE)", "MHTCET"],
            classes: ["Class 5", "Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12"],
            subjects: ["Mathematics", "Science", "Physics", "Chemistry", "Biology", "English", "History", "Geography", "Computer Science", "Commerce", "Accountancy", "Business Studies", "Economics", "Social Science", "Languages", "Hindi", "Sanskrit", "Environmental Studies"],
          },
        },
      });
      const token = await createSession({
        id: userId,
        name: "Master Admin",
        email: MASTER_ADMIN_EMAIL,
        instituteCode: MASTER_INSTITUTE_CODE,
        role: "admin",
        subscriptions: {
          boards: ["CBSE", "ICSE", "Maharashtra Board (MSBSHSE)", "MHTCET"],
          classes: ["Class 5", "Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12"],
          subjects: ["Mathematics", "Science", "Physics", "Chemistry", "Biology", "English", "History", "Geography", "Computer Science", "Commerce", "Accountancy", "Business Studies", "Economics", "Social Science", "Languages", "Hindi", "Sanskrit", "Environmental Studies"],
        },
      });
      response.cookies.set(sessionCookie(token));
      return response;
    }

    // Regular user login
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

    const passwordCheck = await verifyPassword(password, String(user.password || ""));
    if (!passwordCheck.valid) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid password.",
        },
        { status: 401 }
      );
    }

    if (passwordCheck.needsUpgrade) {
      await pool.query(`UPDATE "AppUser" SET "password" = $1 WHERE "id" = $2`, [await hashPassword(password), user.id]);
    }

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        instituteCode: user.instituteCode,
        role: user.role,
        subscriptions:
          user.subscriptions &&
          typeof user.subscriptions === "object" && !Array.isArray(user.subscriptions)
            ? user.subscriptions
            : {
                boards: [],
                classes: [],
                subjects: [],
              },
      },
    });
    const token = await createSession({
      id: String(user.id),
      name: String(user.name),
      email: String(user.email || ""),
      instituteCode: String(user.instituteCode),
      role: String(user.role),
      subscriptions:
        user.subscriptions &&
        typeof user.subscriptions === "object" && !Array.isArray(user.subscriptions)
          ? user.subscriptions
          : {
              boards: [],
              classes: [],
              subjects: [],
            },
    });

    response.cookies.set(sessionCookie(token));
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
