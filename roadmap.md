# Roadmap

## AI Studio photoshoots (in progress)
- [x] Credit spend/refund RPCs (subscriptions.designer_id already unique)
- [x] Server helpers: Gemini-direct (GOOGLE_API_KEY) with Lovable AI Gateway fallback
- [x] Server route /api/studio/generate (auth, ownership, credits, normalized SSE)
- [x] Client SSE parser (stream-image.ts) + eventsource-parser dep
- [x] Rewrite Studio page: pick design, style note, progress, stop, save to design
- [x] Tests for prompt builder + Gemini response normalization (7 passing)
- [ ] Verify build + end-to-end in preview
