import { useEffect, useState } from "react";
import { removePlainBackground } from "@/lib/offline-photo";
import { extraOptions, type ExtraKey, type StudioSettings } from "@/lib/studio-settings";
import { PoseFigure, SceneArt } from "./art";

/** Zoom for each framing; the photo grows from its top so the face stays in view. */
const ZOOM: Record<string, number> = { "Full body": 1, "Three-quarter": 1.35, "Close-up": 1.95 };
const TINT: Record<string, string> = {
  "Soft daylight": "linear-gradient(160deg, rgba(255,255,255,0.35), transparent 60%)",
  "Golden hour": "linear-gradient(160deg, rgba(255,184,77,0.45), rgba(196,94,30,0.25))",
  "Studio flash": "radial-gradient(circle at 50% 30%, rgba(255,255,255,0.35), rgba(0,0,0,0.3))",
  "Evening glow": "linear-gradient(160deg, rgba(122,92,190,0.35), rgba(20,16,52,0.45))",
};

/** The design photo with a plain background cut away, when it has one. */
function useCutout(src: string | undefined) {
  const [cutout, setCutout] = useState<{ url: string; cut: boolean } | null>(null);
  useEffect(() => {
    setCutout(src ? { url: src, cut: false } : null);
    if (!src) return;
    let stale = false;
    void (async () => {
      const bitmap = await createImageBitmap(await (await fetch(src)).blob());
      const fit = Math.min(1, 700 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * fit);
      canvas.height = Math.round(bitmap.height * fit);
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      if (!removePlainBackground(data.data, canvas.width, canvas.height)) return;
      ctx.putImageData(data, 0, 0);
      if (!stale) setCutout({ url: canvas.toDataURL("image/png"), cut: true });
    })().catch(() => {
      // keep showing the original photo
    });
    return () => {
      stale = true;
    };
  }, [src]);
  return cutout;
}

/** A free, instant sketch of the shoot. Drawn in the browser; no AI is called. */
export function LivePreview({
  src,
  name,
  settings,
}: {
  src?: string | undefined;
  name?: string | undefined;
  settings: StudioSettings;
}) {
  const cutout = useCutout(src);
  const extras = (Object.keys(extraOptions) as ExtraKey[]).flatMap((key) => settings[key] ?? []);
  const chips = [
    settings.model,
    settings.age,
    settings.background,
    settings.pose,
    settings.framing,
    ...extras,
  ];

  return (
    <div>
      <div className="relative mx-auto aspect-[4/5] w-full max-w-64 overflow-hidden sm:max-w-[56vh] rounded-3xl border bg-muted">
        <div className="absolute inset-0">
          <SceneArt scene={settings.background} />
        </div>
        {cutout ? (
          <img
            src={cutout.url}
            alt={`${name ?? "Your design"} in a ${settings.background.toLowerCase()} scene`}
            className={`absolute origin-top object-contain transition-transform duration-500 ${cutout.cut ? "inset-x-0 bottom-0 h-[94%] w-full" : "inset-x-[12%] top-[8%] h-[84%] w-[76%] rounded-2xl shadow-xl"}`}
            style={{ transform: `scale(${ZOOM[settings.framing] ?? 1})` }}
          />
        ) : (
          <p className="glass-strong absolute inset-x-6 top-1/2 -translate-y-1/2 rounded-2xl p-4 text-center text-sm">
            Pick a design to see it here.
          </p>
        )}
        {settings.lighting && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: TINT[settings.lighting] }}
          />
        )}
        <span className="glass-strong absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-medium">
          Live preview · free
        </span>
        <figure className="glass-strong absolute bottom-3 right-3 w-20 overflow-hidden rounded-2xl text-center">
          <svg viewBox="0 0 80 100" className="w-full" aria-hidden>
            <PoseFigure pose={settings.pose} />
          </svg>
          <figcaption className="pb-1 text-[10px]">{settings.pose}</figcaption>
        </figure>
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Chosen settings">
        {chips.map((chip) => (
          <li key={chip} className="rounded-full bg-secondary px-3 py-1 text-xs">
            {chip}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        A rough sketch to help you choose: your photo, the backdrop, lighting and crop. The model,
        pose and styling appear only in the AI photo.
      </p>
    </div>
  );
}
