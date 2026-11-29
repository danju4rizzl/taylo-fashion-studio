import { describe, expect, it } from "vitest";
import { imageDataUrl } from "@/lib/stream-image";

describe("imageDataUrl", () => {
  it("labels each image with its real format", () => {
    expect(imageDataUrl("/9j/4AAQ")).toBe("data:image/jpeg;base64,/9j/4AAQ");
    expect(imageDataUrl("UklGRh4A")).toBe("data:image/webp;base64,UklGRh4A");
    expect(imageDataUrl("iVBORw0K")).toBe("data:image/png;base64,iVBORw0K");
  });
});
