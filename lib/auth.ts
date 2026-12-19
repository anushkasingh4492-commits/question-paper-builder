import {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "crypto";
import { cookies } from "next/headers";
import { pool } from "@/lib/db";
import { config } from "@/lib/db";

export const SESSION_COOKIE_NAME = "paper_tree_session";
export { config };
const MAX_AGE_SECONDS = 60 * 60 * 8;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  instituteCode: string;
  role: string;
  subscriptions: {
    boards: string[];
    classes: string[];
    subjects: string[];
  };
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function signingKey(): Buffer {
  const secret = process.env.SESSION_SECRET ?? process.env.DATABASE_URL;

  if (!secret) {
    throw new Error(
      "SESSION_SECRET (or DATABASE_URL) must be set to issue signed sessions."
    );
  }

  return createHash("sha256").update(secret).digest();
}

function signToken(token: string) {
  return createHmac("sha256", signingKey()).update(token).digest("base64url");
}

/**
 * Verifies the cookie signature before any database lookup.
 * Only signed tokens are accepted.
 */
function readToken(cookieValue?: string): string | null {
  if (!cookieValue || cookieValue.length > 200) return null;

  const separator = cookieValue.lastIndexOf(".");
  if (separator < 1 || separator === cookieValue.length - 1) return null;

  const token = cookieValue.slice(0, separator);
  const signature = Buffer.from(cookieValue.slice(separator + 1));
  const expected = Buffer.from(signToken(token));

  if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) {
    return null;
  }

  return token;
}

/**
 * Creates an opaque session token, signs it, and returns the cookie value.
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

  return `${token}.${signToken(token)}`;
}

/**
 * Looks up the session and retrieves the user's CURRENT database details.
 * A deleted, expired, or revoked session is rejected.
 */
export async function validateSessionToken(
  cookieValue?: string
): Promise<SessionUser | null> {
  const token = readToken(cookieValue);
  if (!token) return null;

  const result = await pool.query(
    `
    SELECT
      u."id",
      u."name",
      u."email",
      u."instituteCode",
      u."role",
      u."subscriptions"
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
    role: String(user.role).trim().toLowerCase(),
    subscriptions:
      user.subscriptions &&
      typeof user.subscriptions === "object" && !Array.isArray(user.subscriptions)
        ? user.subscriptions
        : {
            boards: [],
            classes: [],
            subjects: [],
          },
  };
}

/**
 * Revokes the current session in the database.
 */
export async function revokeSession(cookieValue?: string): Promise<void> {
  const token = readToken(cookieValue);
  if (!token) return;

  await pool.query(
    `DELETE FROM public."UserSession" WHERE "tokenHash" = $1`,
    [hashToken(token)]
  );
}

export async function currentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const cookieValue = store.get(SESSION_COOKIE_NAME)?.value;

  return validateSessionToken(cookieValue);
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
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  };
}

export function clearSessionCookie() {
  return {
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  };
}
