import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "paper_tree_session";
const MAX_AGE_SECONDS = 60 * 60 * 8;

export type SessionUser = { id: string; name: string; email: string; instituteCode: string; role: string };

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET must be set to a value of at least 32 characters.");
  return value;
}
function encode(value: string) { return Buffer.from(value).toString("base64url"); }
function sign(value: string) { return createHmac("sha256", secret()).update(value).digest("base64url"); }

export function createSessionToken(user: SessionUser) {
  const payload = encode(JSON.stringify({ ...user, exp: Date.now() + MAX_AGE_SECONDS * 1000 }));
  return `${payload}.${sign(payload)}`;
}
export function readSessionToken(token?: string): SessionUser | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const user = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return user.exp > Date.now() ? user : null;
  } catch { return null; }
}
export async function currentUser() {
  const store = await cookies();
  return readSessionToken(store.get(COOKIE_NAME)?.value);
}
export async function requireUser(role?: "admin") {
  const user = await currentUser();
  if (!user || (role && user.role !== role)) return null;
  return user;
}
export function sessionCookie(token: string) {
  return { name: COOKIE_NAME, value: token, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: MAX_AGE_SECONDS };
}
export function clearSessionCookie() { return { name: COOKIE_NAME, value: "", httpOnly: true, path: "/", maxAge: 0 }; }
