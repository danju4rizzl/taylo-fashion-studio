# How Taylo uses Firebase AI Logic

Firebase AI Logic powers the **listing helper**, found on the design form and in the Photo Studio. Studio photoshoot images do **not** use Firebase (see [photo-studio.md](photo-studio.md)).

## What it does

- **Photo check:** suggests a product name and description, says whether the photo suits a photoshoot, and gives up to three tips.
- **Social caption:** writes a caption from that listing, appearing as it is generated.
- **Speed note:** a plain-language line warns that it can be slow depending on the designer's internet and device.

"Private" in Taylo means only design and photo visibility (a paid Pro feature, see [photo-studio.md](photo-studio.md)). The listing helper has no private mode.

## How it works

| Feature | Use |
|---|---|
| Hybrid inference | Gemini Nano in Chrome first, a cloud Gemini model otherwise |
| Image input | The photo is resized to a JPEG in the browser |
| Structured output | One schema for on-device and cloud replies, validated by the app |
| Streaming | The caption |
| Download progress | A bar while Gemini Nano downloads |
| App Check | reCAPTCHA Enterprise with limited-use tokens |
| Remote Config | `garment_model` changes the cloud model without a deploy (default `gemini-3.5-flash-lite`) |

Code: `src/lib/garment-ai.ts` and `src/components/GarmentAssistant.tsx`. Setup is in the [README](../README.md#-firebase-ai-logic-setup).

## A pitfall worth knowing

In a browser without the built-in `LanguageModel`, the Firebase SDK (13.4.0) ignores `ONLY_ON_DEVICE` and calls the cloud. If an on-device-only option is ever added, it must check availability itself first.

## Limits

- On-device needs desktop Chrome with the built-in model. Locally this needed the flag `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`.
- Firebase's guide says visitors may need a Chrome origin trial token for on-device AI on a live site. This has not been tested on `taylo.shop`.
- On the development machine, an on-device photo check of a real photo took over three minutes, and a caption about one minute.
- On the free tier, Google may use cloud submissions to improve its products. The privacy page says so.
