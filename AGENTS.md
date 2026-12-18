# AGENTS.md

- Root `README.md` is the default create-next-app template; ignore it for app behavior.

## Commands

- Single npm package (`package-lock.json`); do not introduce pnpm/yarn workspace assumptions.
- `npm run dev`, `npm run build`, `npm run start`, `npm run lint`. The build script sets `NODE_OPTIONS=--max-old-space-size=4096`; keep that heap bump.
- No test or typecheck script. Use `npx tsc --noEmit` for typechecking (strict, `noEmit`; `tsconfig.json` also includes generated `.next/types` and `.next/dev/types`).
- Current checkout has a red baseline: `npm run lint` has many pre-existing errors (mostly `no-explicit-any` plus React-hooks lint); `npx tsc --noEmit` currently fails on syntax errors in untracked `app/builders/*.updated.tsx`. Compare against baseline before attributing failures to your edits.

## Wiring and routing

- Next.js 16 App Router, React 19, Tailwind 4, shadcn (`components.json`), strict TypeScript with `@/*` mapped to repo root.
- `proxy.ts` is the auth gate (Next 16 proxy convention), not `middleware.ts`. Public: `/login`, `/api/login`, `/api/logout`, `/favicon.ico`, `/_next/*`, `/assets/*`. Admin-only: `/admin`, `/api/users`, `/api/db-test`, `/api/datasets`, `/api/import`. Add new protected APIs to both `proxy.ts` and route-level `requireUser(...)`.
- Only `route.ts` files are routable. `app/api/questions/route.fixed.ts` is not served, but several pages already fetch `/api/questions`; do not assume that endpoint exists.
- Only `page.tsx` files are routable. `app/builders/*.updated.tsx` and `components/*.updated.tsx` are untracked alternates; this checkout deletes `app/builders/page.tsx` and `app/builders/preview/preview-page.tsx`, so links to `/builders` and `/builders/preview` currently have no pages. `app/question-bank/{Board,Class,Subject,Chapter,Questions}` are zero-byte files, not routes.
- `app/page.tsx` redirects to `/login`; the authenticated UI shell is `components/DashboardLayout.tsx` with `Sidebar`/`Topbar`.

## Data, environment, and persistence

- `DATABASE_URL` is the only app env var actually read; there is no fallback. `.env*` is gitignored and currently Vercel-generated; never commit values. `lib/supabase.ts` is empty.
- Runtime uses raw `pg` in `lib/db.ts`, not Prisma/ORM/migrations (the Prisma skills under `.agents`, `.claude`, and `.windsurf` are tooling references only). Root `database-*.sql` files are ad-hoc helpers, not a full schema; some schema is auto-ensured in code.
- Questions come from static JSON datasets under `data/datasets/...` that are explicitly imported by `lib/loader.ts`; adding a data file alone does nothing. Dataset figure references resolve to browser URLs under `/assets/...`, not filesystem paths.
- `/api/datasets/upload` validates/logs and stores only in memory (`lib/datasetStore.ts`); `/api/import/*` and `lib/import/*` are stubs. Do not claim uploads or imports are persisted.
- Papers, drafts, and subscriptions are written to Postgres; builder working state is also mirrored in browser `localStorage` (`paperData`, `paperDraft`, `paperDraftId`, auth identity keys). Check both when debugging state.

## Auth and UI conventions

- Sessions use an 8-hour `paper_tree_session` cookie; only the SHA-256 token hash is stored in `public."UserSession"`. Passwords are `scrypt$<salt>$<hex>`, with legacy plaintext upgraded on successful login.
- Design rules in `SKILL.md` and `guidelines/README.md` are repo-specific: precise academic voice, sentence case, preserve board marks notation like `[3 marks, March 2019]`; maroon/plum on cream paper surfaces, serif study content vs sans UI chrome, red tags reserved for previous-year questions. Reuse existing tokens and primitives instead of generic Tailwind styling.
