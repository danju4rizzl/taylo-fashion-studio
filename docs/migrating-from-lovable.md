# Migrating Taylo off Lovable

Status: **in progress.** Email (item 2) is done: it calls Resend directly with the new `RESEND_API_KEY` from the verified `mailer.taylo.shop` domain, and a test email was accepted by Resend on 2026-11-08. Everything else below is still to do. This lists every Lovable dependency found in the repo (audited 2026-11-08) and the order to remove them. Keep Lovable running until the cutover step. Do the code changes on a branch, because some of them (build config, preview auth) will stop the Lovable editor preview from working.

## What Lovable provides today

| # | Dependency | Where | Replacement |
|---|---|---|---|
| 1 | Build config wrapper `@lovable.dev/vite-tanstack-config` (bundles TanStack Start, React, Tailwind, tsconfig paths, Nitro with the **Cloudflare** target, `VITE_*` env injection, error-logger plugins) | `vite.config.ts`, `package.json`, `bunfig.toml` | Explicit Vite plugins (see phase 2) |
| 2 | ~~Email through Lovable's Resend connector gateway~~ **Done.** | `src/lib/email/send.server.ts` | Now calls `https://api.resend.com/emails` directly with `RESEND_API_KEY`. Sender is `RESEND_FROM`, default `Taylo <notifications@mailer.taylo.shop>` |
| 3 | AI Gateway fallback for image generation (`LOVABLE_API_KEY`) | `src/routes/api/studio/generate.ts`, `src/lib/studio-generate.server.ts` | Gemini direct (`GOOGLE_API_KEY`) is already the first choice. Remove the fallback. |
| 4 | Migration runner: Drizzle with `LOVABLE_DB_MIGRATION_URL` | `drizzle.config.ts`, `drizzle/migrations/`, `package.json` | Supabase CLI migrations (see phase 3) |
| 5 | Preview auth broker (passes the session to the Lovable editor iframe) | `src/integrations/supabase/previewAuthStorage.ts`, used by `client.ts` | Delete and use the default Supabase storage |
| 6 | Runtime error reporting to the editor | `src/lib/lovable-error-reporting.ts`, used in `src/routes/__root.tsx` | Delete, or swap for Sentry |
| 7 | Cron auth helper (`LOVABLE_CRON_SECRET`) | `src/integrations/supabase/cron-auth.ts` | Not imported anywhere today. Delete, or rename the env var if you add cron routes. |
| 8 | Lovable auth client | `src/integrations/lovable/index.ts`, `@lovable.dev/cloud-auth-js` | Not imported anywhere. Delete. |
| 9 | Hosting, domain and git sync | Lovable project (`.lovable/project.json`) | Your own host (see phase 4) |
| 10 | Copy and docs that mention Lovable | `AGENTS.md`, `README.md`, `src/routes/privacy.tsx`, `roadmap.md`, `bunfig.toml` | Update (phase 6) |
| 11 | Google sign-in credentials | Supabase project's Google provider | Your own Google OAuth client (see phase 3) |

`src/routes/auth.tsx` already calls `supabase.auth.signInWithOAuth` directly, so no code change is needed for Google sign-in. Only the OAuth credentials and redirect URLs change.

The Supabase project (`oiqqrfwjmvjrsfzfyrap`, in `supabase/config.toml`) appears to be a standalone project, and `supabase/external-setup.sql` exists for it. **Confirm in the Supabase dashboard that your own account owns it.** If it is a Lovable Cloud managed project, phase 3 becomes a real data migration (dump and restore, plus moving the storage bucket and auth users).

## Environment variables to carry over
- Server: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` (new account), optional `RESEND_FROM`, `GOOGLE_API_KEY`
- Client (build time): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`
- Drop: `LOVABLE_API_KEY`, `LOVABLE_CRON_SECRET(_PREVIOUS)`, `LOVABLE_DB_MIGRATION_URL`
- Get the current values from the Lovable project settings or secrets before you disconnect. The service role key can be re-read from the Supabase dashboard. `RESEND_API_KEY` and `GOOGLE_API_KEY` are yours, so copy them.

## Plan

### Phase 0: Prepare (no code changes)
- Confirm Supabase ownership (above). If you don't own it, plan a dump and restore first.
- Inventory secrets (above) and where the domain `taylo.shop` is registered and pointed.
- ✅ Resend: your own account has `mailer.taylo.shop` verified. Emails now send from `notifications@mailer.taylo.shop`. Remember to set the new `RESEND_API_KEY` in the production environment.
- Pick a host (phase 4) and a staging URL.

### Phase 1: Remove runtime coupling (safe to do first)
Each item works while still on Lovable, as long as the env vars exist.
1. ✅ **Email (done):** `send.server.ts` posts directly to `https://api.resend.com/emails` with `Authorization: Bearer $RESEND_API_KEY`. The `Idempotency-Key` header and the `sendEmail(to, {subject, html}, key)` signature are unchanged, so `notifications.functions.ts` didn't change.
2. **AI:** require `GOOGLE_API_KEY` in `generate.ts`, delete `generateWithGateway` and the gateway fallback in `studio-generate.server.ts`, and keep the gateway-shaped SSE output that `src/lib/stream-image.ts` parses. Update the error message when the key is missing.
3. **Dead code:** delete `src/integrations/lovable/`, `cron-auth.ts` and the `@lovable.dev/cloud-auth-js` dependency (items 7 and 8).
4. **Preview auth:** remove `previewAuthStorage.ts` and its use in `client.ts`.
5. **Error reporting:** remove `lovable-error-reporting.ts` and its call in `__root.tsx`. The root error boundary stays.
6. Update the "Connect Supabase in Lovable Cloud" error strings in `client.ts`, `client.server.ts` and `auth-middleware.ts`.

### Phase 2: Own the build config
`vite.config.ts` currently delegates everything to `@lovable.dev/vite-tanstack-config`.
1. On a branch, replace it with explicit plugins: `@tanstack/react-start/plugin/vite` (`tanstackStart`, keeping `server: { entry: "server" }`), `@vitejs/plugin-react`, `@tailwindcss/vite`, `vite-tsconfig-paths`, and `nitro/vite` with the preset for your host. `nitro` is already a dependency.
2. Recreate what the wrapper did: the `@` path alias (also in `tsconfig.json`), `VITE_*` env injection (Vite does this by default) and React/TanStack dedupe.
3. Remove `@lovable.dev/vite-tanstack-config` from `package.json` and the `@lovable.dev/*` entries in `bunfig.toml`.
4. Check: `bun run build`, `bun run dev`, `bun run test` and the type check. SSR, the `/api/studio/generate` SSE stream and the `/api/public/studio/image` route need a manual pass, since they depend on the server target.
5. Check how env vars are read at runtime. The code uses `process.env[...]` on the server, which works on Node and on Cloudflare with `nodejs_compat`, but confirm on your chosen host.

### Phase 3: Database, auth and migrations
1. **Migrations:** create `supabase/migrations/` and copy `drizzle/migrations/0000`–`0006` to timestamped names (`20260101000000_initial.sql`, and so on), keeping the SQL unchanged. Link the project with `supabase link` and baseline the history with `supabase migration repair --status applied <versions>` for migrations already in the database. Do not replay them.
2. **Cleanup:** once `supabase db push` works, remove `drizzle/`, `drizzle.config.ts`, and `drizzle-kit` and `drizzle-orm` from `package.json`. Update `AGENTS.md` and `docs/referrals.md`, which mention `drizzle/migrations`.
3. **Google sign-in:** create a Google Cloud OAuth client, add it under Supabase → Authentication → Providers → Google, and add the Supabase callback URL to Google's authorized redirect URIs.
4. **Auth URLs:** in Supabase → Authentication → URL Configuration, set the Site URL to `https://www.taylo.shop` and add the redirect URLs the app uses (`/dashboard`, `/auth`, plus the staging URL).
5. **Check:** the `designs` bucket stays private, and its storage policies and the `on_auth_user_created_designer` trigger exist.

### Phase 4: Host and staging
- The current build targets **Cloudflare** (Nitro default, `.wrangler/` exists locally). Cloudflare Workers is the lowest-risk choice. Vercel or a Node server is possible by changing the Nitro preset.
- Deploy to a staging URL with the env vars above. Test: sign up (email and Google), onboarding and publishing a store, a referral signup (`/auth?mode=signup&ref=CODE`), AI studio generation, image upload, checkout, and each email.
- `.github/workflows/indexnow.yml` runs on a GitHub `deployment_status` event for the `Production` environment. Cloudflare Pages and Vercel send these through their GitHub integration. Otherwise change the trigger.

### Phase 5: Cutover
1. Lower the DNS TTL a day ahead.
2. Point `taylo.shop` and `www.taylo.shop` at the new host and keep the Lovable project untouched as a fallback.
3. Re-run the staging checks on production and watch the logs.
4. Run for about a week. Keep Lovable, and the old `*.lovable.app` URL, until you're sure nothing needs it.

### Phase 6: Cleanup
- Disconnect the GitHub repo from Lovable, then delete the Lovable block at the top of `AGENTS.md` (the "don't rewrite history" warning no longer applies), `.lovable/`, and the Lovable sections of `README.md`.
- Update `src/routes/privacy.tsx` (remove "Lovable AI Gateway" and "Supabase / Lovable") and `roadmap.md`. Both are user-facing or historical copy, so reword them.
- `src/test/seo.test.ts` uses `taylo-app.lovable.app` only as a non-production host example. It can stay.

## Rollback
Until phase 5 step 4 finishes, the Lovable deployment still works as long as phase 1 and 2 changes live on a branch (or still run there). Reverting means pointing DNS back. Database changes are the only one-way part, so take a Supabase backup before phase 3.

## Open questions
- Does your Supabase account own `oiqqrfwjmvjrsfzfyrap`? (Decides whether phase 3 is a data migration.)
- Which host: Cloudflare, Vercel or your own server?
- Do you want error monitoring (Sentry) to replace the Lovable reporting?
