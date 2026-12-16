CREATE TABLE IF NOT EXISTS public."UserSubscription" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "board" TEXT NOT NULL,
  "class" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "createdBy" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT "UserSubscription_user_course_unique"
    UNIQUE ("userId", "board", "class", "subject")
);

CREATE INDEX IF NOT EXISTS "UserSubscription_userId_idx"
  ON public."UserSubscription" ("userId");

CREATE INDEX IF NOT EXISTS "UserSubscription_course_idx"
  ON public."UserSubscription" ("board", "class", "subject");
