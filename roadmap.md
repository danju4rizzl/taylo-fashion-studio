# Roadmap

## Studio settings and gallery
- [ ] Selectable model, age, background, pose and custom prompt
- [ ] Automatically store completed photos and show owner history
- [ ] Public gallery with database-enforced Pro-only privacy
- [ ] Verify settings, persistence and access rules

## AI Studio photoshoots — done
- [x] Credit spend/refund RPCs (subscriptions.designer_id already unique)
- [x] Server helpers: Gemini-direct (GOOGLE_API_KEY) with Lovable AI Gateway fallback
- [x] Server route /api/studio/generate (auth, ownership, credits, normalized SSE)
- [x] Client SSE parser (stream-image.ts) + eventsource-parser dep
- [x] Rewrite Studio page: pick design, style note, progress, stop, save to design
- [x] Tests for prompt builder + Gemini response normalization (7 passing)
- [x] Verified end-to-end in preview: generated a real photoshoot, saved it, credits 10 → 9
