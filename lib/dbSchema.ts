import { pool } from "@/lib/db";

const schemaPromises = new Map<string, Promise<void>>();

function runOnce(key: string, statements: string[]): Promise<void> {
  const existing = schemaPromises.get(key);
  if (existing) return existing;

  const task = (async () => {
    for (const statement of statements) {
      await pool.query(statement);
    }
  })().catch((error) => {
    schemaPromises.delete(key);
    throw error;
  });

  schemaPromises.set(key, task);
  return task;
}

export function ensureAppUserSchema(): Promise<void> {
  return runOnce("AppUser", [
    `CREATE TABLE IF NOT EXISTS public."AppUser" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL DEFAULT '',
      "email" VARCHAR(320),
      "instituteCode" TEXT NOT NULL DEFAULT '',
      "password" TEXT NOT NULL DEFAULT '',
      "role" TEXT NOT NULL DEFAULT 'user',
      "subscriptions" JSONB NOT NULL DEFAULT '{}'::jsonb,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `ALTER TABLE public."AppUser"
      ADD COLUMN IF NOT EXISTS "name" TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE public."AppUser"
      ADD COLUMN IF NOT EXISTS "email" VARCHAR(320)`,
    `ALTER TABLE public."AppUser"
      ADD COLUMN IF NOT EXISTS "instituteCode" TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE public."AppUser"
      ADD COLUMN IF NOT EXISTS "password" TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE public."AppUser"
      ADD COLUMN IF NOT EXISTS "role" TEXT NOT NULL DEFAULT 'user'`,
    `ALTER TABLE public."AppUser"
      ADD COLUMN IF NOT EXISTS "subscriptions" JSONB NOT NULL DEFAULT '{}'::jsonb`,
    `ALTER TABLE public."AppUser"
      ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()`,
    `CREATE INDEX IF NOT EXISTS "AppUser_email_idx"
      ON public."AppUser" (LOWER("email"))`,
    `CREATE INDEX IF NOT EXISTS "AppUser_instituteCode_idx"
      ON public."AppUser" (LOWER("instituteCode"))`,
    `INSERT INTO public."AppUser" ("id", "name", "email", "instituteCode", "password", "role", "subscriptions", "createdAt")
     VALUES ('master-admin', 'Master Admin', 'admin@papertree.com', 'PAPERTREE-MASTER-2026', '', 'admin', '{}'::jsonb, NOW())
     ON CONFLICT ("id") DO UPDATE SET
       "name" = EXCLUDED."name",
       "email" = EXCLUDED."email",
       "instituteCode" = EXCLUDED."instituteCode",
       "password" = EXCLUDED."password",
       "role" = EXCLUDED."role",
       "subscriptions" = EXCLUDED."subscriptions",
       "createdAt" = EXCLUDED."createdAt"`,
  ]);
}

export function ensureSessionSchema(): Promise<void> {
  return runOnce("UserSession", [
    `CREATE TABLE IF NOT EXISTS public."UserSession" (
      "id" TEXT PRIMARY KEY,
      "tokenHash" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "expiresAt" TIMESTAMPTZ NOT NULL,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `ALTER TABLE public."UserSession"
      ADD COLUMN IF NOT EXISTS "tokenHash" TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE public."UserSession"
      ADD COLUMN IF NOT EXISTS "userId" TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE public."UserSession"
      ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "UserSession_tokenHash_key"
      ON public."UserSession" ("tokenHash")`,
    `CREATE INDEX IF NOT EXISTS "UserSession_userId_idx"
      ON public."UserSession" ("userId")`,
    `CREATE INDEX IF NOT EXISTS "UserSession_expiresAt_idx"
      ON public."UserSession" ("expiresAt")`,
  ]);
}

export function ensurePaperSchema(): Promise<void> {
  return runOnce("Paper", [
    `CREATE TABLE IF NOT EXISTS public."Paper" (
      "id" TEXT PRIMARY KEY,
      "title" TEXT NOT NULL DEFAULT 'Untitled paper',
      "createdBy" TEXT NOT NULL DEFAULT '',
      "instituteCode" TEXT NOT NULL DEFAULT '',
      "paperData" JSONB NOT NULL DEFAULT '{}'::jsonb,
      "status" TEXT NOT NULL DEFAULT 'draft',
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW
    )`,
    `ALTER TABLE public."Paper"
      ADD COLUMN IF NOT EXISTS "title" TEXT NOT NULL DEFAULT 'Untitled paper'`,
    `ALTER TABLE public."Paper"
      ADD COLUMN IF NOT EXISTS "createdBy" TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE public."Paper"
      ADD COLUMN IF NOT EXISTS "instituteCode" TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE public."Paper"
      ADD COLUMN IF NOT EXISTS "paperData" JSONB NOT NULL DEFAULT '{}'::jsonb`,
    `ALTER TABLE public."Paper"
      ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'draft'`,
    `ALTER TABLE public."Paper"
      ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()`,
    `ALTER TABLE public."Paper"
      ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()`,
    `CREATE INDEX IF NOT EXISTS "Paper_instituteCode_idx"
      ON public."Paper" ("instituteCode")`,
    `CREATE INDEX IF NOT EXISTS "Paper_createdAt_idx"
      ON public."Paper" ("createdAt" DESC)`,
  ]);
}

export function ensureDraftSchema(): Promise<void> {
  return runOnce("PaperDraft", [
    `CREATE TABLE IF NOT EXISTS public."PaperDraft" (
      "id" TEXT PRIMARY KEY,
      "title" TEXT NOT NULL DEFAULT 'Untitled draft',
      "createdBy" TEXT NOT NULL DEFAULT '',
      "instituteCode" TEXT NOT NULL DEFAULT '',
      "draftData" JSONB NOT NULL DEFAULT '{}'::jsonb,
      "status" TEXT NOT NULL DEFAULT 'draft',
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW
    )`,
    `ALTER TABLE public."PaperDraft"
      ADD COLUMN IF NOT EXISTS "title" TEXT NOT NULL DEFAULT 'Untitled draft'`,
    `ALTER TABLE public."PaperDraft"
      ADD COLUMN IF NOT EXISTS "createdBy" TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE public."PaperDraft"
      ADD COLUMN IF NOT EXISTS "instituteCode" TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE public."PaperDraft"
      ADD COLUMN IF NOT EXISTS "draftData" JSONB NOT NULL DEFAULT '{}'::jsonb`,
    `ALTER TABLE public."PaperDraft"
      ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'draft'`,
    `ALTER TABLE public."PaperDraft"
      ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()`,
    `ALTER TABLE public."PaperDraft"
      ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()`,
    `CREATE INDEX IF NOT EXISTS "PaperDraft_instituteCode_idx"
      ON public."PaperDraft" ("instituteCode")`,
    `CREATE INDEX IF NOT EXISTS "PaperDraft_updatedAt_idx"
      ON public."PaperDraft" ("updatedAt" DESC)`,
  ]);
}

export function ensureSubscriptionSchema(): Promise<void> {
  return runOnce("UserSubscription", [
    `CREATE TABLE IF NOT EXISTS public."UserSubscription" (
      "id" TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "board" TEXT NOT NULL,
      "class" TEXT NOT NULL,
      "subject" TEXT NOT NULL,
      "createdBy" TEXT NOT NULL DEFAULT '',
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `ALTER TABLE public."UserSubscription"
      ADD COLUMN IF NOT EXISTS "createdBy" TEXT NOT NULL DEFAULT ''`,
    `CREATE INDEX IF NOT EXISTS "UserSubscription_userId_idx"
      ON public."UserSubscription" ("userId")`,
    `CREATE INDEX IF NOT EXISTS "UserSubscription_course_idx"
      ON public."UserSubscription" ("board", "class", "subject")`,
  ]);
}

export async function ensureCoreSchema(): Promise<void> {
  await ensureAppUserSchema();
  await ensureSessionSchema();
  await ensurePaperSchema();
  await ensureDraftSchema();
  await ensureSubscriptionSchema();
}