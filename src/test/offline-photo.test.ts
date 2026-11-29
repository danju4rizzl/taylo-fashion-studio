import { describe, expect, it } from "vitest";
import { removePlainBackground } from "@/lib/offline-photo";

const WHITE = [255, 255, 255, 255];
const BLACK = [0, 0, 0, 255];
const image = (rows: string[]) =>
  new Uint8ClampedArray(
    rows.flatMap((row) => [...row].flatMap((c) => (c === "#" ? BLACK : WHITE))),
  );
const alphas = (pixels: Uint8ClampedArray) => [...pixels].filter((_, i) => i % 4 === 3);

describe("removePlainBackground", () => {
  it("clears the backdrop but keeps white details enclosed by the garment", () => {
    const pixels = image([".....", ".###.", ".#.#.", ".###.", "....."]);
    expect(removePlainBackground(pixels, 5, 5)).toBe(true);
    const alpha = alphas(pixels);
    expect(alpha[0]).toBe(0); // backdrop
    expect(alpha[6]).toBe(255); // garment
    expect(alpha[12]).toBe(255); // white print inside the garment
  });

  it("leaves a busy photo untouched", () => {
    const pixels = image(["#.#.", ".#.#", "#.#.", ".#.#"]);
    expect(removePlainBackground(pixels, 4, 4)).toBe(false);
    expect(alphas(pixels).every((a) => a === 255)).toBe(true);
  });
});
