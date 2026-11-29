import { describe, expect, it } from "vitest";
import { parseGarmentReport } from "@/lib/garment-ai";

const good = {
  name: "Blue Wrap Dress",
  description: "A blue dress.",
  readyForPhotoshoot: false,
  tips: ["Add light."],
};

describe("parseGarmentReport", () => {
  it("reads plain and fenced JSON", () => {
    expect(parseGarmentReport(JSON.stringify(good))).toEqual(good);
    expect(parseGarmentReport("```json\n" + JSON.stringify(good) + "\n```")).toEqual(good);
  });

  it("keeps at most three text tips", () => {
    const report = parseGarmentReport(
      JSON.stringify({ ...good, tips: ["a", 2, "", "b", "c", "d"] }),
    );
    expect(report.tips).toEqual(["a", "b", "c"]);
  });

  it("rejects incomplete or non-JSON output", () => {
    expect(() => parseGarmentReport("Sorry, I can't")).toThrow();
    expect(() => parseGarmentReport(JSON.stringify({ ...good, name: " " }))).toThrow();
    expect(() =>
      parseGarmentReport(JSON.stringify({ ...good, readyForPhotoshoot: "yes" })),
    ).toThrow();
  });
});
