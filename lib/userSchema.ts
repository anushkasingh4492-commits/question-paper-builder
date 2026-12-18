import { ensureAppUserSchema as ensureSchema } from "@/lib/dbSchema";

export async function ensureAppUserSchema(): Promise<void> {
  return ensureSchema();
}
