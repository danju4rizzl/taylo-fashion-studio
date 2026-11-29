/** A design's photos. The one with the lowest position is the cover. */
export type ProductPhoto = { id?: string; url: string; position: number; is_ai?: boolean };

export function sortPhotos<T extends ProductPhoto>(photos: readonly T[] | null | undefined): T[] {
  return [...(photos ?? [])].sort((a, b) => a.position - b.position);
}

export function coverPhoto<T extends ProductPhoto>(photos: readonly T[] | null | undefined): T | undefined {
  return sortPhotos(photos)[0];
}

/** New positions after making `coverId` the cover; everything else keeps its order. Only changed rows are returned. */
export function coverOrder<T extends ProductPhoto & { id: string }>(photos: readonly T[], coverId: string): { id: string; position: number }[] {
  const sorted = sortPhotos(photos);
  const cover = sorted.find((p) => p.id === coverId);
  if (!cover) return [];
  return [cover, ...sorted.filter((p) => p !== cover)]
    .map((p, i) => ({ id: p.id, position: i, before: p.position }))
    .filter((p) => p.position !== p.before)
    .map(({ id, position }) => ({ id, position }));
}

/** Position for a photo added at the end of the gallery. */
export function nextPosition(photos: readonly ProductPhoto[] | null | undefined) {
  return photos?.length ? Math.max(...photos.map((p) => p.position)) + 1 : 0;
}

/** URL a public Photo Studio image is served from in the store. Matches the check in migration 0004. */
export function studioImageUrl(origin: string, generationId: string) {
  return `${origin}/api/public/studio/image/${generationId}`;
}

/** True when a gallery URL points at this Photo Studio image (any origin). */
export function isStudioImage(url: string, generationId: string, resultUrl?: string | null) {
  return url.endsWith(`/api/public/studio/image/${generationId}`) || (!!resultUrl && url === resultUrl);
}
