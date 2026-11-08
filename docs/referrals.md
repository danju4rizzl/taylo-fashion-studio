# Referrals

Storefront owners (designers) refer other designers to Taylo with a personal link.

## Phase 1 (built): credits for the referrer

**Rule:** the referrer gets **10 AI credits** when someone signs up through their link and **publishes their first store** (a published store with at least one product). The new designer gets no extra bonus. Signup alone earns nothing, because that is easy to fake.

### Flow
1. Each designer has a `designers.referral_code` (8 chars). The link is `/auth?mode=signup&ref=CODE`, shown on **Settings → Refer & earn** with copy and WhatsApp share buttons. `my_referral_code()` creates a code on demand for rows that predate referrals.
2. **Capture**
   - `src/routes/auth.tsx` reads `?ref=`, saves it to localStorage (`src/lib/referral.ts`) and passes it in the email `signUp` metadata (`options.data.ref`).
   - The `handle_new_designer()` trigger reads `ref` from metadata, sets `designers.referred_by` and inserts a `referrals` row with status `pending`. Unknown codes and self-referral are ignored, and a bad code never blocks signup.
   - Google sign-in can't carry metadata, so onboarding calls `apply_referral(code)` from the stored code. That only works for accounts under 2 days old with no store and no existing referral.
3. **Reward:** at the end of `finish()` in `src/routes/_authenticated/onboarding.tsx`, `qualify_referral()` runs. It checks the caller has a published store with a product and a `pending` referral, then marks it `rewarded` and adds 10 credits to the referrer's `subscriptions.ai_credits`. It is atomic and idempotent, and returns the referral id only on the first reward.
4. **Email:** `notifyReferralReward` (`src/lib/notifications.functions.ts`) emails the referrer once. It is claimed with `referrals.reward_email_sent_at`, and the idempotency key is `referral-<id>`.

### Data model (`drizzle/migrations/0006_referrals.sql`)
- `designers.referral_code` (unique), `designers.referred_by`
- `referrals`: `referrer_id`, `referred_id` (unique, so one referrer per person), `status` (`pending` | `rewarded`), `reward_credits`, `rewarded_at`, `reward_email_sent_at`. A referrer can only read their own rows. All writes go through SECURITY DEFINER functions.
- Also in `supabase/external-setup.sql`. Run that file or the migration on the external project.

### Anti-abuse
- `referred_id` is unique, and `referrer_id <> referred_id` is enforced.
- The reward needs a published store plus a product.
- Cap of 50 rewards per referrer per calendar month. Over the cap, the referral stays `pending`.
- Credits can only be granted inside `qualify_referral()`. Clients can't write `subscriptions` or `referrals`.

### Changing the reward
The amount `10` appears in `qualify_referral()` (twice) and in the copy in `dashboard.settings.tsx` and `referralRewardEmail`. Change it with a new migration that redefines the function, not by editing 0006.

## Later phases (not built)
Most of these need a payment gateway (e.g. Paystack). Today "Go Pro" isn't wired to anything and `plan = 'pro'` is set by hand, so money, plan and fee rewards wait for billing.

| Phase | What | Needs |
|---|---|---|
| 2 | Plan or money rewards: a free Pro month at N referrals, a share of the referred designer's first Pro payment, or a platform-fee discount (5% → lower) | Payment gateway, plan upgrade/expiry flow, fee logic at checkout. Add `reward_type` and `reward_value` to `referrals`, and pay out on the referred designer's first successful payment, not on store publish. |
| 3 | Milestones: +30 credits at 3 referrals, an "Ambassador" badge at 10 | Count `rewarded` rows in `qualify_referral()` and show the badge in the dashboard. |
| 4 | "Made with Taylo" storefront footer link carrying the owner's `ref` code | Public storefront change in `s.$slug.tsx`. Make it opt-out for Pro. |
| 5 | Leaderboard and monthly prize | A view over `referrals` grouped by referrer, with opt-in display names. |
| 6 | Double-sided bonus: extra credits for the new designer | Grant in `qualify_referral()` to `referred_id`. |

### Open questions
- Clawback if the referred account is deleted or refunded. The `ON DELETE CASCADE` on `referrals` removes the row but keeps the credits.
- Whether the monthly cap should stay once rewards are cash.
- Whether `apply_referral` should also accept codes after the 2-day window (support requests).
