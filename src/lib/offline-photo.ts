// On-device fallback for the studio: puts the designer's own garment photo on a
// painted backdrop with plain canvas code. No network and no AI model, so it
// cannot add a fashion model or change the pose.

const WIDTH = 1024;
const HEIGHT = 1280;
const TOLERANCE = 38;

/** Wall (top) and floor (bottom) colours for each studio background option. */
const BACKDROPS: Record<string, [string, string]> = {
  Studio: ["#f4f2ef", "#d9d5cf"],
  "City street": ["#c9cdd2", "#7d8289"],
  Garden: ["#dce8d2", "#8fa980"],
  Beach: ["#cfe6f2", "#e3cfa5"],
  Rooftop: ["#f3c9a0", "#8d6f6a"],
  Runway: ["#2a2a31", "#cfccc6"],
};

/**
 * Makes a plain photo background transparent by flood filling from the edges.
 * Returns false, leaving the pixels alone, when the edges aren't one plain colour.
 */
export function removePlainBackground(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): boolean {
  const border: number[] = [];
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) border.push(y * width, y * width + width - 1);

  const mean = [0, 1, 2].map(
    (c) => border.reduce((sum, i) => sum + pixels[i * 4 + c]!, 0) / border.length,
  );
  const isBackground = (i: number) =>
    mean.every((value, c) => Math.abs(pixels[i * 4 + c]! - value) <= TOLERANCE);
  if (border.filter(isBackground).length < border.length * 0.9) return false;

  const seen = new Uint8Array(width * height);
  const stack = border.filter(isBackground);
  for (const i of stack) seen[i] = 1;
  while (stack.length) {
    const i = stack.pop()!;
    pixels[i * 4 + 3] = 0;
    const x = i % width;
    for (const next of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
      if (next < 0 || next >= width * height || seen[next] || !isBackground(next)) continue;
      seen[next] = 1;
      stack.push(next);
    }
  }
  return true;
}

/** Browser only. Returns a PNG data URL. */
export async function composeOfflinePhoto(source: Blob, background: string): Promise<string> {
  const bitmap = await createImageBitmap(source);
  const fit = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const cutout = document.createElement("canvas");
  cutout.width = Math.round(bitmap.width * fit);
  cutout.height = Math.round(bitmap.height * fit);
  const cut = cutout.getContext("2d", { willReadFrequently: true })!;
  cut.drawImage(bitmap, 0, 0, cutout.width, cutout.height);
  bitmap.close();
  const data = cut.getImageData(0, 0, cutout.width, cutout.height);
  const removed = removePlainBackground(data.data, cutout.width, cutout.height);
  if (removed) cut.putImageData(data, 0, 0);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d")!;
  const [wall, floor] = BACKDROPS[background] ?? BACKDROPS["Studio"]!;
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, wall);
  gradient.addColorStop(0.7, wall);
  gradient.addColorStop(1, floor);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const scale = Math.min((WIDTH * 0.84) / cutout.width, (HEIGHT * 0.88) / cutout.height);
  const w = cutout.width * scale;
  const h = cutout.height * scale;
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 22;
  ctx.drawImage(cutout, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
  return canvas.toDataURL("image/png");
}
