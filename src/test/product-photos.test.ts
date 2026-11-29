import { describe, expect, it } from "vitest";
import { coverOrder, coverPhoto, isStudioImage, nextPosition, studioImageUrl } from "@/lib/product-photos";

const photos = [
  { id: "a", url: "a.jpg", position: 0 },
  { id: "b", url: "b.jpg", position: 10, is_ai: true },
  { id: "c", url: "c.jpg", position: 3 },
];

describe("product photos", () => {
  it("uses the lowest position as the cover", () => {
    expect(coverPhoto(photos)?.id).toBe("a");
    expect(coverPhoto([])).toBeUndefined();
    expect(coverPhoto(null)).toBeUndefined();
  });

  it("moves the chosen photo first and keeps the others in order", () => {
    expect(coverOrder(photos, "b")).toEqual([{ id: "b", position: 0 }, { id: "a", position: 1 }, { id: "c", position: 2 }]);
  });

  it("only returns rows whose position changes", () => {
    expect(coverOrder([{ id: "a", url: "", position: 0 }, { id: "b", url: "", position: 1 }], "a")).toEqual([]);
    expect(coverOrder(photos, "missing")).toEqual([]);
  });

  it("adds new photos after the last one", () => {
    expect(nextPosition(photos)).toBe(11);
    expect(nextPosition([])).toBe(0);
  });

  it("recognises Photo Studio images whatever the site address", () => {
    const url = studioImageUrl("https://taylo.shop", "123e4567-e89b-12d3-a456-426614174000");
    expect(isStudioImage(url, "123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    expect(isStudioImage("http://localhost:8080/api/public/studio/image/123e4567-e89b-12d3-a456-426614174000", "123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    expect(isStudioImage("https://x/old.png", "id", "https://x/old.png")).toBe(true);
    expect(isStudioImage("https://x/other.png", "id", null)).toBe(false);
  });
});
