import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cleanText, effectiveLayout, isProLayout, LAYOUTS, layoutInfo, orderWithFeatured, PRO_LAYOUTS } from "@/lib/store-layouts";

describe("store layouts", () => {
  it("keeps the three original layouts free so existing stores don't change", () => {
    for (const id of ["grid", "editorial", "minimal"]) expect(isProLayout(id)).toBe(false);
    expect(PRO_LAYOUTS).toEqual(["boutique", "lookbook", "magazine"]);
  });

  it("shows Gallery when a free owner has a Pro layout saved", () => {
    expect(effectiveLayout("boutique", "pay_as_you_sell")).toBe("grid");
    expect(effectiveLayout("boutique", null)).toBe("grid");
    expect(effectiveLayout("boutique", "pro")).toBe("boutique");
    expect(effectiveLayout("editorial", null)).toBe("editorial");
  });

  it("treats unknown layouts as Gallery", () => {
    expect(layoutInfo("nonsense").id).toBe("grid");
    expect(effectiveLayout(undefined, "pro")).toBe("grid");
  });

  it("matches the database's list of layouts and Pro layouts", () => {
    const sql = readFileSync("drizzle/migrations/0009_store_customization.sql", "utf8");
    for (const l of LAYOUTS) expect(sql).toContain(`'${l.id}'`);
    expect(sql).toContain(`SELECT _layout IN (${PRO_LAYOUTS.map((id) => `'${id}'`).join(", ")})`);
  });

  it("puts the featured design first and keeps the rest in order", () => {
    const list = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(orderWithFeatured(list, "c").map((p) => p.id)).toEqual(["c", "a", "b"]);
    expect(orderWithFeatured(list, "missing").map((p) => p.id)).toEqual(["a", "b", "c"]);
    expect(orderWithFeatured(list, null)).not.toBe(list);
  });

  it("turns blank text into null and trims to the limit", () => {
    expect(cleanText("   ", 10)).toBeNull();
    expect(cleanText("  hello  ", 10)).toBe("hello");
    expect(cleanText("abcdefghijkl", 5)).toBe("abcde");
  });
});
