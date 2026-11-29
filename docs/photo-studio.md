# Photo Studio

The dashboard page for AI photoshoots (`/dashboard/studio`). It was called "AI Studio" before.

## Two views

The designer picks a view next to "Build your scene". The choice is remembered in the browser.

| View | What it offers |
|---|---|
| **Simple** (default) | Model, background and framing, as plain buttons |
| **Pro** | Four steps (Model, Scene, Shot, Styling) with picture examples, optional extras and a free-text direction |

"Pro" here is only the name of the view. It is free on every plan and is not the Pro subscription.

Choices that the Simple view hides are never sent from it: age and pose go back to their defaults, and optional extras and free text are left out (`simpleSettings` in `src/lib/studio-settings.ts`).

## Settings

- **Always set:** model, age, background (Studio, City street, Garden, Beach, Rooftop, Runway), pose, framing.
- **Optional (Pro view):** lighting, mood, hair, footwear, accessory. Tap a chosen one again to remove it.

Add a value in `studioOptions` or `extraOptions`, give it a drawing in `src/components/studio/art.tsx`, and it appears in the builder. A new background also needs a colour pair in `src/lib/offline-photo.ts`.

## Live preview

Drawn in the browser as choices change, at no cost. It shows the design photo, backdrop, lighting tint and crop, plus a small pose figure. It is a sketch: the model, pose and styling only appear in the AI photo. A plain photo background is cut away; a busy one stays.

## Generating

1. A pop-up confirms the choices, the credit cost and, for public photos, that the photo will appear in the gallery.
2. The server (`/api/studio/generate`) spends one credit and calls Gemini image generation. This is billed to the project's Google account.
3. If it fails, the credit is returned and a labelled preview is made on the device instead. It is not AI and is not saved.
4. Offline, the device preview is made straight away, with no credit used. The page must already be open.

## Around the page

- A three-step guide opens on a first visit and from "How it works".
- Remaining AI photos show as a bar in the sidebar (under the header on phones). The bar is out of 10, or 200 on Pro, and grows if referral credits take the balance higher.
- The desktop sidebar collapses to icons.

## Components

`src/components/studio/`: `SimpleOptions`, `OptionBuilder`, `LivePreview`, `StudioDialogs` and `art`. The credit bar is `src/components/CreditsMeter.tsx`.
