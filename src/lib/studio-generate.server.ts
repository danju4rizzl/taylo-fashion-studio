import { GoogleGenAI } from "@google/genai";

// Server-only: AI photoshoot generation for the Studio.
// Order of providers: the workspace's Google Gemini key (GOOGLE_API_KEY or
// GEMINI_API_KEY) when configured, otherwise the Lovable AI Gateway as fallback.

export const GEMINI_MODEL = "gemini-nano-banana-2.1";
export const GATEWAY_MODEL = "google/gemini-3.1-flash-lite-image";
const GATEWAY_BASE = "https://ai.gateway.lovable.dev";

export type SourceImage = { mimeType: string; data: string };

export function buildPhotoshootPrompt(styleNote?: string): string {
  const base =
    "Professional fashion photoshoot: the exact garment in the reference photo, worn by a fashion model. " +
    "Keep the fabric, print, colours, cut and embellishments identical to the reference — do not redesign the garment. " +
     "Soft editorial lighting, sharp focus on the garment. Follow the styling direction for model, age, background, pose and framing; default to a full-body shot and clean studio backdrop when no direction is given.";
  const note = styleNote?.trim();
  return note ? `${base} Styling direction: ${note}.` : base;
}

export async function fetchImageAsBase64(url: string): Promise<SourceImage> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load the design photo (${res.status})`);
  const mimeType = res.headers.get("content-type")?.split(";")[0] || "image/jpeg";
  const bytes = new Uint8Array(await res.arrayBuffer());
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return { mimeType, data: btoa(bin) };
}

type GeminiPart = { inlineData?: { data?: string }; inline_data?: { data?: string } };

/** Pulls the first generated image out of a Gemini generateContent response. */
export function extractGeminiImage(json: unknown): string | null {
  const parts = (json as { candidates?: { content?: { parts?: GeminiPart[] } }[] })?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return null;
  for (const part of parts) {
    const data = part?.inlineData?.data ?? part?.inline_data?.data;
    if (typeof data === "string" && data.length > 100) return data;
  }
  return null;
}

export type GeminiResult =
  | { ok: true; b64: string }
  /** `unavailable`: billing/quota/key problem on our side — retrying won't help until it's fixed. */
  | { ok: false; unavailable: boolean };

/**
 * Direct Google Gemini via the official @google/genai SDK, using the same
 * generateContent + responseModalities: [IMAGE] shape as Firebase AI Logic.
 * Non-streaming on purpose: returns the finished image, or a failure the caller
 * can fall back from. Never throws.
 */
export async function generateWithGeminiDirect(
  apiKey: string,
  prompt: string,
  image: SourceImage,
): Promise<GeminiResult> {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        { role: "user", parts: [{ text: prompt }, { inlineData: { mimeType: image.mimeType, data: image.data } }] },
      ],
      config: { responseModalities: ["IMAGE"] },
    });
    const b64 = extractGeminiImage(response);
    if (b64) return { ok: true, b64 };
    const reason = response.candidates?.[0]?.finishReason ?? response.promptFeedback?.blockReason ?? "no image";
    console.error(`[studio] Gemini ${GEMINI_MODEL} returned no image (${reason})`);
    return { ok: false, unavailable: false };
  } catch (error) {
    const status = (error as { status?: number })?.status;
    console.error(`[studio] Gemini ${GEMINI_MODEL} failed (${status ?? "network"}):`, error instanceof Error ? error.message : error);
    // 401/403 bad key, 402 prepaid credits depleted, 429 quota exhausted.
    return { ok: false, unavailable: status === 401 || status === 402 || status === 403 || status === 429 };
  }
}

/** Lovable AI Gateway fallback — generate-content format, streamed SSE passthrough. */
export function generateWithGateway(
  apiKey: string,
  prompt: string,
  image: SourceImage,
  stream: boolean,
  signal?: AbortSignal,
) {
  return fetch(`${GATEWAY_BASE}/v1/images/generations`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: GATEWAY_MODEL,
      contents: [
        { role: "user", parts: [{ text: prompt }, { inlineData: { mimeType: image.mimeType, data: image.data } }] },
      ],
      generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
      ...(stream ? { stream: true } : {}),
    }),
    signal: signal ?? null,
  });
}

/** One normalized SSE frame carrying a finished image (matches the gateway's shape). */
export function completedEventSse(b64: string): string {
  return `event: image_generation.completed\ndata: ${JSON.stringify({ type: "image_generation.completed", b64_json: b64 })}\n\n`;
}
