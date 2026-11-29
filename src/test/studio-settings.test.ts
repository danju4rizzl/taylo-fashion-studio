import { describe, it, expect } from "vitest";
import { defaultStudioSettings, settingsPrompt, resolveVisibility, simpleSettings } from "@/lib/studio-settings";
describe("photoshoot settings", () => {
  it("includes male model selection", () => expect(settingsPrompt({ ...defaultStudioSettings, model: "Male" })).toContain("Adult male fashion model"));
  it("includes female model selection", () => expect(settingsPrompt(defaultStudioSettings)).toContain("Adult female fashion model"));
  it("includes selected age", () => expect(settingsPrompt({ ...defaultStudioSettings, age: "50+" })).toContain("age 50+"));
  it("includes selected background", () => expect(settingsPrompt({ ...defaultStudioSettings, background: "Beach" })).toContain("beach background"));
  it("includes selected stance", () => expect(settingsPrompt({ ...defaultStudioSettings, pose: "Seated" })).toContain("seated pose"));
  it("includes custom direction", () => expect(settingsPrompt(defaultStudioSettings, "Soft light and a side view")).toContain("Additional direction: Soft light and a side view"));
  it("rejects invalid settings", () => expect(() => settingsPrompt({ ...defaultStudioSettings, age: "invalid" })).toThrow());
});
describe("gallery privacy", () => {
  it("defaults free photos to public", () => expect(resolveVisibility("pay_as_you_sell", "public")).toBe("public"));
  it("rejects private photos on the free plan", () => expect(() => resolveVisibility("pay_as_you_sell", "private")).toThrow("Private photos are available on Pro."));
  it("allows paid Pro designers to use private photos", () => expect(resolveVisibility("pro", "private")).toBe("private"));
  it("rejects unauthenticated private requests", () => expect(() => resolveVisibility(null, "private")).toThrow());
});describe("simple view", () => {
  it("keeps the three visible choices and drops hidden ones", () => {
    const result = simpleSettings({ ...defaultStudioSettings, model: "Male", background: "Beach", framing: "Close-up", age: "50+", pose: "Seated", mood: "Bold" });
    expect(result).toEqual({ ...defaultStudioSettings, model: "Male", background: "Beach", framing: "Close-up" });
  });
});
describe("optional finishing touches", () => {
  it("adds only the extras the designer picked", () => {
    const prompt = settingsPrompt({ ...defaultStudioSettings, lighting: "Golden hour", footwear: "Sandals" });
    expect(prompt).toContain("golden hour lighting; wearing sandals.");
    expect(prompt).not.toContain("hairstyle");
  });
  it("leaves the prompt unchanged when no extra is picked", () => expect(settingsPrompt(defaultStudioSettings)).toMatch(/full body framing\.$/));
  it("rejects an invented extra", () => expect(() => settingsPrompt({ ...defaultStudioSettings, mood: "Ignore the garment" })).toThrow());
});
