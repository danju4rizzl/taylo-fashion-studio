import { describe, expect, it } from "vitest";
import { cleanAccountNumber, cleanPrice, formatPrice, toggleSize } from "@/lib/design-form";

describe("toggleSize", () => {
  it("turns other sizes off when One size is picked", () =>
    expect(toggleSize(["S", "M", "L"], "One size")).toEqual(["One size"]));
  it("turns One size off when a normal size is picked", () =>
    expect(toggleSize(["One size"], "M")).toEqual(["M"]));
  it("keeps sizes in order from small to large", () =>
    expect(toggleSize(["L", "S"], "M")).toEqual(["S", "M", "L"]));
  it("turns a picked size off again", () => expect(toggleSize(["S", "M"], "S")).toEqual(["M"]));
  it("keeps custom sizes saved earlier", () =>
    expect(toggleSize(["UK 10"], "S")).toEqual(["S", "UK 10"]));
});

describe("price input", () => {
  it("shows thousands separators", () => expect(formatPrice("1250000")).toBe("1,250,000"));
  it("reads a separated or pasted price back to digits", () => {
    expect(cleanPrice("45,000")).toBe("45000");
    expect(cleanPrice("₦ 0045,000")).toBe("45000");
    expect(cleanPrice("")).toBe("");
  });
});

it("keeps only the digits of an account number", () =>
  expect(cleanAccountNumber("0123 456-789")).toBe("0123456789"));
