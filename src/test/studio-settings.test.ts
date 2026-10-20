import { describe, it, expect } from "vitest";
import { defaultStudioSettings, settingsPrompt, resolveVisibility } from "@/lib/studio-settings";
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
});