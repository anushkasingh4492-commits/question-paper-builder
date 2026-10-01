import { pool } from "@/lib/db";

let schemaPromise: Promise<void> | null = null;

/**
 * Keeps the existing AppUser table compatible with the email-based login.
 * The operation is idempotent, so it is safe for local and serverless use.
 */
export async function ensureAppUserSchema() {
  if (!schemaPromise) {
    schemaPromise = pool
      .query(`
        ALTER TABLE "AppUser"
        ADD COLUMN IF NOT EXISTS "email" VARCHAR(320)
      `)
      .then(() => undefined)
      .catch((error) => {
        schemaPromise = null;
        throw error;
      });
  }

  return schemaPromise;
}
