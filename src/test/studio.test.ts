import { describe, expect, it } from "vitest";
import {
  buildPhotoshootPrompt,
  completedEventSse,
  extractGeminiImage,
} from "@/lib/studio-generate.server";

describe("buildPhotoshootPrompt", () => {
  it("always tells the model to keep the garment identical", () => {
    const prompt = buildPhotoshootPrompt();
    expect(prompt).toContain("identical to the reference");
    expect(prompt).toContain("do not redesign");
  });

  it("appends the designer's styling note when given", () => {
    const prompt = buildPhotoshootPrompt("Lagos street style, golden hour");
    expect(prompt).toContain("Styling direction: Lagos street style, golden hour.");
  });

  it("omits the styling direction when the note is blank", () => {
    expect(buildPhotoshootPrompt("   ")).not.toContain("Styling direction");
  });
});

describe("extractGeminiImage", () => {
  const b64 = "a".repeat(200);

  it("reads inlineData from a Gemini response", () => {
    const json = { candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: b64 } }] } }] };
    expect(extractGeminiImage(json)).toBe(b64);
  });

  it("also accepts the snake_case inline_data shape", () => {
    const json = { candidates: [{ content: { parts: [{ inline_data: { data: b64 } }] } }] };
    expect(extractGeminiImage(json)).toBe(b64);
  });

  it("returns null when the response has no image part", () => {
    expect(extractGeminiImage({ candidates: [{ content: { parts: [{ text: "sorry" }] } }] })).toBeNull();
    expect(extractGeminiImage({})).toBeNull();
  });
});

describe("completedEventSse", () => {
  it("emits a parseable SSE frame with the completed event type", () => {
    const frame = completedEventSse("QUJD");
    expect(frame.startsWith("event: image_generation.completed\n")).toBe(true);
    const dataLine = frame.split("\n")[1] ?? "";
    expect(dataLine.startsWith("data: ")).toBe(true);
    const payload = JSON.parse(dataLine.slice(6));
    expect(payload.type).toBe("image_generation.completed");
    expect(payload.b64_json).toBe("QUJD");
  });
});
