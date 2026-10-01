-- Optional manual migration for the email-based login.
-- The application also creates this column automatically when /api/users or /api/login is called.
ALTER TABLE "AppUser"
ADD COLUMN IF NOT EXISTS "email" VARCHAR(320);
