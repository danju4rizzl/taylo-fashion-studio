<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Dashboard data is read/written from the browser client under RLS (owner via `owns_store`); public storefront reads go through `getStorefront` server fn with a publishable client so SSR works.
- Uploads go to the private `designs` bucket under `<uid>/` and are stored as long-lived signed URLs (workspace blocks public buckets).
- Studio photos use storage paths in the private designs bucket, never persistent signed URLs. Public photos stream through an uncached RLS-checked image route; owner history downloads private photos under owner RLS. A database trigger enforces paid-only privacy; store attachment is an explicit public action.
- Glass/blob/page-enter styles live as `@utility` in src/styles.css; components use those instead of ad hoc colors.
- AI Studio generation lives in the server route `src/routes/api/studio/generate.ts` (not a serverFn — it streams SSE). It authenticates via the client's bearer token, spends one credit through the `spend_ai_credit` RPC before generating, and refunds on total failure. Provider order: direct Google Gemini when `GOOGLE_API_KEY` is set, else the Lovable AI Gateway; both paths emit the gateway-normalized SSE shape so `src/lib/stream-image.ts` parses either.
- App emails go through Resend via the connector gateway (`src/lib/email/send.server.ts`, called only from `src/lib/notifications.functions.ts`); each email is claimed once with a `*_sent_at`/`last_status_emailed` column so retries never double-send. Why: user chose Resend with their own key.
- Referrals (phase 1: referrer gets 10 AI credits when a referred designer publishes their first store) are documented, with the later-phase roadmap, in `docs/referrals.md`. Credits are granted only by the `qualify_referral()` RPC.
- Plan for leaving Lovable (audit of every dependency, phased steps, rollback) is in `docs/migrating-from-lovable.md`. Nothing in it is done yet.
