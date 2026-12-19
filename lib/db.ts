import { Pool } from "pg";

const globalForDb = globalThis as unknown as {
  pool: Pool | undefined;
};

const isSupabaseUrl = process.env.DATABASE_URL?.includes("supabase.com");

export const pool =
  globalForDb.pool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: isSupabaseUrl
      ? { rejectUnauthorized: false }
      : process.env.NODE_ENV === "production"
      ? { rejectUnauthorized: false }
      : undefined,
    max: 5,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pool = pool;
}

// Server-only marker to prevent client bundling of pg module
export const config = { serverOnly: true };
