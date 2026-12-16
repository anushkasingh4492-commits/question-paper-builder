import { createHash, randomBytes, randomUUID } from "crypto";
import { cookies } from "next/headers";
import { pool } from "@/lib/db";

const COOKIE_NAME = "paper_tree_session";
const MAX_AGE_SECONDS = 60 * 60 * 8;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  instituteCode: string;
  role: string;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Creates an opaque session token.
 * Only its SHA-256 hash is stored in the database.
 */
export async function createSession(user: SessionUser): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + MAX_AGE_SECONDS * 1000);

  await pool.query(
    `
    INSERT INTO public."UserSession"
      ("id", "tokenHash", "userId", "expiresAt")
    VALUES ($1, $2, $3, $4)
    `,
    [randomUUID(), tokenHash, user.id, expiresAt]
  );

  return token;
}

/**
 * Looks up the session and retrieves the user's CURRENT database details.
 * A deleted, expired, or revoked session is rejected.
 */
export async function validateSessionToken(
  token?: string
): Promise<SessionUser | null> {
  if (!token || token.length > 200) return null;

  const result = await pool.query(
    `
    SELECT
      u."id",
      u."name",
      u."email",
      u."instituteCode",
      u."role"
    FROM public."UserSession" s
    INNER JOIN public."AppUser" u
      ON u."id" = s."userId"
    WHERE s."tokenHash" = $1
      AND s."expiresAt" > NOW()
    LIMIT 1
    `,
    [hashToken(token)]
  );

  if (result.rows.length === 0) return null;

  const user = result.rows[0];

  return {
    id: String(user.id),
    name: String(user.name),
    email: String(user.email || ""),
    instituteCode: String(user.instituteCode),
    role: String(user.role),
  };
}

/**
 * Revokes the current session in the database.
 */
export async function revokeSession(token?: string): Promise<void> {
  if (!token || token.length > 200) return;

  await pool.query(
    `DELETE FROM public."UserSession" WHERE "tokenHash" = $1`,
    [hashToken(token)]
  );
}

export async function currentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;

  return validateSessionToken(token);
}

export async function requireUser(role?: "admin") {
  const user = await currentUser();

  if (!user || (role && user.role !== role)) {
    return null;
  }

  return user;
}

export function sessionCookie(token: string) {
  return {
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  };
}

export function clearSessionCookie() {
  return {
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  };
}
