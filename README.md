# Taylo Fashion Studio

Build a web app called "Taylo" — a platform where African fashion designers can launch an online store in a few clicks and generate AI photoshoots of their designs worn by AI models.

DESIGN SYSTEM (very important — apply everywhere) - Strict black and white theme. Pure black (#000000), pure white (#FFFFFF), and grays only. No other colors anywhere, including buttons, badges, and charts. - Apple-style "liquid glass" effect on cards, navigation bar, modals, and floating panels: - Semi-transparent backgrounds (white at 8–12% opacity on dark sections, black at 4–6% on light sections) - backdrop-filter: blur(24px) saturate(180%) - 1px borders in white at 15–20% opacity - Subtle inner highlight along the top edge (inset box-shadow) to mimic light hitting glass - Soft, large-radius shadows - Rounded corners: 20–28px on cards, full pill shape on buttons - Glass only looks good over something, so place large soft black/white gradient blobs and high-contrast fashion photography behind glass elements. - Typography: Inter or SF-style sans-serif. Large, tight headlines (font-weight 600, letter-spacing -0.02em). Generous whitespace. - Smooth micro-interactions: buttons scale slightly on press, cards lift on hover, page transitions fade and slide gently. - Fully responsive and mobile-first — most designers will use this on their phones. - Support both light mode (white base) and dark mode (black base), with a toggle. USER-FRIENDLINESS RULES - Every main action reachable in 2 taps or fewer. - Plain, friendly language. No jargon ("Add a design", not "Create SKU"). - Empty states with a clear next step and a short illustration-style message. - Inline help tooltips on anything non-obvious. - Large tap targets (min 44px), clear focus states, good contrast for accessibility. - Show progress indicators for anything that takes time (especially AI generation). PAGES TO BUILD NOW

1. Landing page - Floating glass navigation bar (logo, Features, Pricing, Log in, "Start your store" button) - Hero: big headline "Your fashion brand, online in minutes." with subtext about AI photoshoots, two buttons (Start free / See examples), and a glass card showing a sample store preview - Section: "From fabric to photoshoot" — 3 glass cards explaining: Upload your design → AI dresses a model → Sell instantly - Before/after showcase: a flat garment photo next to an AI model wearing it - Pricing section with two glass cards: - Pay-as-you-sell: free to start, small fee per sale - Pro monthly subscription: lower per-sale fee, more AI generations, custom domain - Testimonials and a final call to action - Clean footer 2. Sign up / log in - Email and Google sign-in - Glass card centered over a soft gradient background 3. Store setup onboarding (step-by-step wizard, 4 steps with a progress bar) - Step 1: Brand name and store link (taylo.shop/brandname), with live availability check - Step 2: Upload logo, pick a store layout (3 black-and-white templates with previews) - Step 3: Add your first design (photo upload, name, price in Naira with currency option, sizes) - Step 4: Connect payouts (bank account details placeholder) → "Your store is live!" celebration screen 4. Designer dashboard - Glass sidebar on desktop, bottom tab bar on mobile: Home, Designs, AI Studio, Orders, Store, Settings - Home: sales this week, orders, store visits, AI credits left (as glass stat cards), recent orders list, quick actions - Designs: grid of products with search, filters, and an "Add design" button; edit, hide, or delete each 5. Public storefront (what customers see) - Clean, minimal product grid - Product page with image gallery, size selector, quantity, and "Add to bag" - Glass slide-in cart panel and simple checkout page

BACKEND - Use Supabase for authentication, database, and image storage. - Tables: designers, stores, products, product_images, orders, order_items, ai_generations, subscriptions. - Row-level security so designers only see and edit their own data. - Use realistic placeholder data so every screen looks complete.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0025c2f2-21ce-4d96-8844-bd5f01a3d422).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
