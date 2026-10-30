# Roadmap

## Studio settings and gallery
- [x] Selectable model, age, background, pose and custom prompt
- [x] Automatically store completed photos and show owner history
- [x] Public gallery with database-enforced Pro-only privacy
- [x] Verify real generation, reload persistence, store attachment, signed-out public access, free-plan privacy rejection, and phone layout; 19 tests passed

## AI Studio photoshoots — done
- [x] Credit spend/refund RPCs (subscriptions.designer_id already unique)
- [x] Server helpers: Gemini-direct (GOOGLE_API_KEY) with Lovable AI Gateway fallback
- [x] Server route /api/studio/generate (auth, ownership, credits, normalized SSE)
- [x] Client SSE parser (stream-image.ts) + eventsource-parser dep
- [x] Rewrite Studio page: pick design, style note, progress, stop, save to design
- [x] Tests for prompt builder + Gemini response normalization (7 passing)
- [x] Verified end-to-end in preview: generated a real photoshoot, saved it, credits 10 → 9

## Email notifications
- [x] Resend connected (taylo.kavaradigital.com)
- [x] Welcome email on signup, store-created email
- [x] Customer: order received, making, shipped, delivered/thank-you emails
- [x] Shop owner: new order email
- [ ] Later: buyer order tracking + purchase history page
