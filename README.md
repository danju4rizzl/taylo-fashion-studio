<div align="center">

# 🧵 Taylo Fashion Studio

**Your fashion brand, online in minutes.**

A platform where African fashion designers launch an online store in a few taps and create AI photoshoots of their designs worn by AI models. 🇳🇬✨

[Website](https://www.taylo.shop) · [Roadmap](#-roadmap) · [Contributing](#-contributing) · [Referral system](#-referral-system)

</div>

---

## 📖 Table of contents
- [✨ Features](#-features)
- [🎁 Referral system](#-referral-system)
- [🧰 Tech stack](#-tech-stack)
- [🚀 Getting started](#-getting-started)
- [🔐 Environment variables](#-environment-variables)
- [🗄️ Database and migrations](#️-database-and-migrations)
- [🗂️ Project structure](#️-project-structure)
- [🎨 Design system](#-design-system)
- [🧪 Scripts and testing](#-scripts-and-testing)
- [🗺️ Roadmap](#-roadmap)
- [🤝 Contributing](#-contributing)
- [🙏 Credits](#-credits)
- [📄 License](#-license)

---

## ✨ Features

### 🛍️ For designers
- **Store in 4 steps** 🪄: a guided onboarding wizard with a brand name, a store link (`taylo.shop/yourbrand`) with a live availability check, a logo, one of 3 layouts (Gallery, Editorial, Minimal), a first design and payout details.
- **Dashboard** 📊: sales, orders, store visits and AI credits at a glance, plus Designs, Photo Studio, Orders, Store and Settings pages. A collapsible sidebar with an AI photo credit bar on desktop, and a bottom tab bar on mobile.
- **Designs** 👗: add, edit, hide or delete products, with photos, price (₦ or other currency) and sizes.
- **Orders** 📦: see orders and move them through *new → making → shipped → delivered*. The buyer is emailed at each step.
- **Store settings** 🏪: edit your storefront and your bank payout details.

### 📸 Listing helper (hybrid AI)
- Add a design photo, and the app drafts the product name and description and says whether the photo is good enough for a photoshoot.
- Writes a **social caption** from that listing, with a plain note that it can be slow depending on internet and device.
- Runs on **Gemini Nano in Chrome** when available and falls back to **Gemini in the cloud**, both through **Firebase AI Logic**. The result shows where it ran.
- Code: [`src/lib/garment-ai.ts`](src/lib/garment-ai.ts). Details: [docs/firebase-ai-logic.md](docs/firebase-ai-logic.md). Setup: [below](#-firebase-ai-logic-setup).

### 🤖 Photo Studio
- Create **AI photoshoots** of a design worn by a model.
- Two views: **Simple** (three quick choices) and **Pro** (picture-based model, scene, shot and styling steps with optional extras). Details: [docs/photo-studio.md](docs/photo-studio.md).
- A free **live preview** changes as you choose, a short guide helps first-time users, and a confirmation shows the cost before generating.
- If generation fails or you're offline, a labelled preview is made on your device.
- Live progress with a stop button. Results are saved automatically and kept in your history.
- Add a generated photo to a design in one tap.
- **Credits:** every new designer gets **10 free credits**, and each generation costs 1. A failed generation is refunded automatically.
- **Public gallery** 🖼️: completed photos can appear in a public gallery. **Private photos are Pro-only**, enforced by a database trigger.

### 🛒 For customers
- A clean storefront with a product grid, product pages (gallery, sizes, quantity) and a slide-in bag.
- Simple checkout with **bank-transfer** payment to the designer's account.
- Order confirmation and status emails. 💌

### 💌 Emails
Sent through [Resend](https://resend.com) from `notifications@mailer.taylo.shop`. Each email is sent at most once, even on retries.
- Designer: welcome, store is live, new order, and a referral reward. 🎁
- Customer: order received, making, shipped, delivered.

### 🌍 Discoverability (SEO and AI search)
Sitemap, `robots.txt`, `llms.txt`, canonical URLs, JSON-LD, and [IndexNow](https://www.indexnow.org) submission after each production deploy. 🔎

### 💸 Pricing
| Plan | Price | Fee per sale | Includes |
|---|---|---|---|
| **Pay-as-you-sell** | Free | 5% | Store, dashboard, 10 free AI credits |
| **Pro** | ₦15,000 / month | 2% | Private photos, more AI credits, custom domain, priority support |

> ⚠️ Online payment for Pro isn't wired up yet, so Pro is set manually for now. See the [roadmap](#-roadmap).

---

## 🎁 Referral system

Designers can invite other designers and earn free AI credits. **Phase 1 is live.**

- 🔗 Every designer has a personal link on **Settings → Refer & earn**: `/auth?mode=signup&ref=CODE`, with Copy and WhatsApp share buttons.
- 🎉 **Reward:** the referrer gets **10 free AI credits** when the person they invited signs up *and* publishes their first store (with at least one product). Signing up alone earns nothing.
- 📧 The referrer gets an email when the reward lands.
- 🛡️ **Abuse guards:** no self-referral, one referrer per person, a published store with a product is required, and a cap of 50 rewards per referrer per month. Credits are only granted by the `qualify_referral()` database function.
- 🔮 **Coming next:** Pro-month and money rewards, milestone bonuses, an Ambassador badge, a "Made with Taylo" footer link, and a leaderboard. These wait for a payment gateway.

Full details, the data model and the later phases are in [`docs/referrals.md`](docs/referrals.md).

---

## 🧰 Tech stack

| Area | Tools |
|---|---|
| Framework | [TanStack Start](https://tanstack.com/start) (SSR), TanStack Router, TanStack Query, React |
| Styling | Tailwind CSS, [shadcn/ui](https://ui.shadcn.com) components, custom "liquid glass" utilities |
| Backend | [Supabase](https://supabase.com): Postgres with Row Level Security, Auth (email and Google), private Storage |
| AI | Google Gemini for image generation, streamed to the browser over SSE |
| Email | Resend |
| Server | Nitro (Cloudflare target by default) |
| Tooling | Vite, TypeScript, Vitest, ESLint, Prettier, Bun |

---

## 🚀 Getting started

**You need:** [Bun](https://bun.sh) (the repo has a `bun.lock`; npm also works), Node.js 20+, and a Supabase project.

```sh
git clone https://github.com/danju4rizzl/taylo-fashion-studio.git
cd taylo-fashion-studio
bun install
cp .env.example .env   # then fill in the values
bun run dev
```

Open the URL Vite prints. 🎉

---

## 🔐 Environment variables

All settings live in one file, `.env`, which is gitignored; `.env.example` lists every variable. **Never commit service keys.** 🔒

| Variable | Where | Purpose |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | server | Supabase connection (public key) |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Admin client for emails and server functions |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID` | browser | Supabase client |
| `GOOGLE_API_KEY` (or `GEMINI_API_KEY`) | server | Gemini image generation |
| `RESEND_API_KEY` | server | Sending emails |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | browser | Firebase AI Logic (listing helper) |
| `VITE_FIREBASE_RECAPTCHA_SITE_KEY` | browser | App Check (reCAPTCHA Enterprise) |
| `FIREBASE_APPCHECK_DEBUG_TOKEN` | local dev only | App Check debug token |
| `LOVABLE_API_KEY` | server | Needed today only for the AI fallback. Going away when we [leave Lovable](docs/migrating-from-lovable.md). |

---

## 🔥 Firebase AI Logic setup

The listing helper stays hidden until these are set.

1. Create a project in the [Firebase console](https://console.firebase.google.com) (the free Spark plan is enough) and add a **Web app**. Copy its config into the `VITE_FIREBASE_*` variables.
2. Open **AI Logic**, click **Get started** and choose the **Gemini Developer API**.
3. Open **App Check**, register the web app with **reCAPTCHA Enterprise**, and put the site key in `VITE_FIREBASE_RECAPTCHA_SITE_KEY`.
4. For local development, run the app, use the helper once, copy the debug token printed in the browser console, add it under **App Check → Manage debug tokens**, and save it as `FIREBASE_APPCHECK_DEBUG_TOKEN` in `.env`. Do not give it a `VITE_` prefix: builds copy every `VITE_` value into the public bundle.
5. Optional: add a `garment_model` string parameter in **Remote Config** to switch the cloud model without a deploy.
6. For on-device inference, use desktop Chrome 139+, enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and restart. Other browsers use the cloud model.

---

## 🗄️ Database and migrations

- Migrations are plain SQL files in [`drizzle/migrations/`](drizzle/migrations), numbered `0000`, `0001`, and so on, and listed in `meta/_journal.json`.
- [`supabase/external-setup.sql`](supabase/external-setup.sql) is the same schema in one file, for running in the Supabase SQL editor on a fresh project.
- Generated types live in `src/integrations/supabase/types.ts`.
- Main tables: `designers`, `stores`, `products`, `product_images`, `orders`, `order_items`, `ai_generations`, `subscriptions`, `referrals`.
- 🔒 **Row Level Security** is on everywhere. Designers only see and edit their own data, and the public storefront reads only published stores.
- Private AI photos use storage paths in the private `designs` bucket and are served through an RLS-checked route, never through permanent public links.

**Adding a migration:**
1. Add `drizzle/migrations/000N_name.sql` and an entry in `meta/_journal.json`.
2. Append it to `supabase/external-setup.sql`.
3. Update `src/integrations/supabase/types.ts`.
4. Anything that changes credits or plans must go through a `SECURITY DEFINER` function. Clients can't write `subscriptions` directly.

---

## 🗂️ Project structure

```text
src/
├── routes/              # Pages and API routes (TanStack file routing)
│   ├── index.tsx        # Landing page
│   ├── auth.tsx         # Sign up / log in (+ referral capture)
│   ├── gallery.tsx      # Public AI photo gallery
│   ├── s.$slug.*        # Public storefront, product pages, checkout
│   ├── _authenticated/  # Onboarding and the designer dashboard
│   └── api/studio/      # AI generation (SSE) and public image routes
├── components/          # Shared UI (shadcn components in ui/)
├── lib/                 # Data queries, email templates, server functions, referral helpers
├── integrations/supabase/  # Supabase clients, middleware, generated types
└── styles.css           # Theme tokens and glass/blob/page-enter utilities
drizzle/migrations/      # SQL migrations
supabase/                # Consolidated setup SQL
docs/                    # Photo Studio, Firebase AI Logic, referrals, SEO and migration docs
```

---

## 🎨 Design system

- ⚫⚪ **Strict black and white** with grays only. No other colors in buttons, badges or charts.
- 🪟 Apple-style **liquid glass** on cards, nav and panels. Use the `@utility` classes in `src/styles.css` (`glass`, `blob`, `page-enter`) and don't hand-roll colors.
- 🔤 Inter or SF-style type, tight headlines, generous whitespace.
- 📱 Mobile-first, with light and dark mode and a toggle.
- 🗣️ Plain, friendly language ("Add a design", not "Create SKU"), and 44px minimum tap targets.

---

## 🧪 Scripts and testing

| Command | What it does |
|---|---|
| `bun run dev` | Start the dev server |
| `bun run build` | Production build |
| `bun run preview` | Preview the production build |
| `bun run test` | Run the Vitest suite |
| `bun run lint` | ESLint |
| `bun run format` | Prettier |
| `bun run indexnow` | Submit URLs to IndexNow |

---

## 🗺️ Roadmap

The short version is below. The detailed, checkable list is in [`roadmap.md`](roadmap.md).

**✅ Done**
- Landing page, auth (email and Google), 4-step onboarding, dashboard, storefront and checkout
- Photo Studio with Simple and Pro views, credits, saved history and a public gallery with Pro-only privacy
- Transactional emails (designer and customer)
- SEO and AI-search baseline, privacy and terms pages
- Referral system, phase 1 🎁

**🔜 Next**
- 💳 Payment gateway (e.g. Paystack) and a real "Go Pro" flow
- 🔁 Monthly AI credits for Pro, and credit top-ups
- 🎁 Referral phases 2–6 (plan and money rewards, milestones, badge, footer link, leaderboard)
- 🚚 Move off Lovable to our own hosting and Supabase migrations. See [`docs/migrating-from-lovable.md`](docs/migrating-from-lovable.md).

**🔭 Later**
- 🌐 Custom domains for Pro stores
- 🧾 Buyer order tracking and purchase history
- 📈 Better analytics and error monitoring

---

## 🤝 Contributing

Contributions are welcome. 💛

1. **Fork** the repo and create a branch: `git switch -c feature/short-description`.
2. **Set up** locally (see [Getting started](#-getting-started)).
3. **Make your change.** Keep it focused, follow the [design system](#-design-system), and match the code around it.
4. **Check it:**
   ```sh
   bun run lint
   bun run test
   bun run build
   ```
5. **Open a pull request** against `main` that explains what changed and why, with screenshots for UI changes. 📸

**Ground rules**
- 🚫 **Don't rewrite published history** (force-push, or rebase, amend or squash pushed commits). `main` is connected to Lovable, and rewriting it can wipe project history there.
- 🔑 Never commit secrets. `.env` is gitignored for a reason.
- 🗄️ Database changes need a migration and the follow-up steps in [Database and migrations](#️-database-and-migrations).
- 🔒 Keep RLS intact. Credits and plans may only change through `SECURITY DEFINER` functions.
- 📝 Update the docs and this README when behavior changes.

**Found a bug or have an idea?** Open an issue with steps to reproduce, or a short description of the idea. 🐛💡

---

## 🙏 Credits

- 👨🏾‍💻 Built and maintained by [@danju4rizzl](https://github.com/danju4rizzl).
- 💜 Started with [Lovable](https://lovable.dev) ([editor project](https://lovable.dev/projects/0025c2f2-21ce-4d96-8844-bd5f01a3d422)). We're planning to move off it. See the [migration plan](docs/migrating-from-lovable.md).
- 🧱 [TanStack](https://tanstack.com), [Supabase](https://supabase.com), [shadcn/ui](https://ui.shadcn.com), [Tailwind CSS](https://tailwindcss.com), [Resend](https://resend.com), [Google Gemini](https://ai.google.dev), [Vite](https://vitejs.dev) and [Vitest](https://vitest.dev).
- 🌍 And the African fashion designers this is built for. 🧵

---

## 📄 License

Licensed under the [Apache License 2.0](LICENSE).
