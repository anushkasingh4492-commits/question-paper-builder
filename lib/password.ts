import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "crypto";
import { promisify } from "util";
const scrypt = promisify(scryptCallback);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  if (!stored.startsWith("scrypt$")) return { valid: password === stored, needsUpgrade: password === stored };
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return { valid: false, needsUpgrade: false };
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  return { valid: expected.length === derived.length && timingSafeEqual(expected, derived), needsUpgrade: false };
}
