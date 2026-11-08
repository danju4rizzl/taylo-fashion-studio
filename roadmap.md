# Roadmap 🗺️

Legend: ✅ done · 🔜 next · 🔭 later. A summary lives in the [README](README.md#-roadmap).

## ✅ Done

### Studio settings and gallery
- [x] Selectable model, age, background, pose and custom prompt
- [x] Automatically store completed photos and show owner history
- [x] Public gallery with database-enforced Pro-only privacy
- [x] Verify real generation, reload persistence, store attachment, signed-out public access, free-plan privacy rejection, and phone layout; 19 tests passed

### AI Studio photoshoots
- [x] Credit spend/refund RPCs (subscriptions.designer_id already unique)
- [x] Server helpers: Gemini-direct (GOOGLE_API_KEY) with Lovable AI Gateway fallback
- [x] Server route /api/studio/generate (auth, ownership, credits, normalized SSE)
- [x] Client SSE parser (stream-image.ts) + eventsource-parser dep
- [x] Rewrite Studio page: pick design, style note, progress, stop, save to design
- [x] Tests for prompt builder + Gemini response normalization (7 passing)
- [x] Verified end-to-end in preview: generated a real photoshoot, saved it, credits 10 → 9

### Email notifications
- [x] Resend connected (taylo.shop)
- [x] Welcome email on signup, store-created email
- [x] Customer: order received, making, shipped, delivered/thank-you emails
- [x] Shop owner: new order email

### SEO and AI search
- [x] Sitemap, robots, llms.txt, canonicals, JSON-LD
- [x] IndexNow key, submit script and post-deploy workflow
- [x] Privacy and terms pages

### Referrals, phase 1 🎁
- [x] Referral code and link per designer, shown in Settings → Refer & earn
- [x] Referrer earns 10 AI credits when the referred designer publishes their first store
- [x] Reward email, anti-abuse guards, monthly cap. See [docs/referrals.md](docs/referrals.md)

## 🔜 Next

### Payments and plans 💳
- [ ] Add a payment gateway (e.g. Paystack) and wire up "Go Pro"
- [ ] Plan upgrade, renewal and expiry flow (today `plan = 'pro'` is set by hand)
- [ ] Apply the 2% / 5% per-sale fee at checkout (today it is only described on the pricing page)
- [ ] Grant 200 AI credits per month on Pro (the copy promises it, nothing grants it yet)
- [ ] Credit top-ups for any plan

### Referrals, later phases 🎁
Need the payment gateway for the money and plan rewards. Details in [docs/referrals.md](docs/referrals.md).
- [ ] Phase 2: plan or money rewards (free Pro month, share of first payment, or fee discount)
- [ ] Phase 3: milestone bonuses and an Ambassador badge
- [ ] Phase 4: "Made with Taylo" storefront footer link carrying the owner's code
- [ ] Phase 5: leaderboard and monthly prize
- [ ] Phase 6: double-sided bonus for the new designer

### Leave Lovable 🚚
Plan and checklist in [docs/migrating-from-lovable.md](docs/migrating-from-lovable.md).
- [ ] Phase 0: confirm Supabase ownership, collect secrets, verify the Resend domain
- [ ] Phase 1: email direct to Resend, drop the AI gateway fallback, delete dead Lovable code
- [ ] Phase 2: replace `@lovable.dev/vite-tanstack-config` with explicit Vite plugins
- [ ] Phase 3: Supabase CLI migrations, Google OAuth client, auth redirect URLs
- [ ] Phase 4–6: host and staging, cutover, cleanup

## 🔭 Later
- [ ] Custom domains for Pro stores (advertised on the pricing page, not built)
- [ ] Buyer order tracking and purchase history page
- [ ] Online payment at checkout for customers (today it is manual bank transfer)
- [ ] Better analytics for designers (sales over time, top designs)
- [ ] Error monitoring (e.g. Sentry) to replace the Lovable error reporting
- [ ] Add a `LICENSE` file and a `CONTRIBUTING.md` if outside contributions grow
