import { useState } from "react";
import {
  Check,
  Clock,
  Cloud,
  Copy,
  Cpu,
  Loader2,
  MessageSquareText,
  ScanSearch,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  analyzeGarment,
  garmentAiConfigured,
  writeCaption,
  type GarmentAnalysis,
} from "@/lib/garment-ai";

type Props = {
  /** The design photo. Give this component a `key` per photo so results reset. */
  source: Blob | string;
  /** When set, the designer can copy the suggested listing into their form. */
  onApply?: (listing: { name: string; description: string }) => void;
};

function SourceNote({ onDevice, what }: { onDevice: boolean; what: "photo" | "listing" }) {
  return (
    <p className="flex items-center gap-2 text-xs text-muted-foreground">
      {onDevice ? (
        <Cpu className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <Cloud className="h-3.5 w-3.5 shrink-0" />
      )}
      {onDevice
        ? `Made on your device. The AI did not upload your ${what}.`
        : "Made by Google AI in the cloud."}
    </p>
  );
}

/** Plain-language heads-up: speed depends on the designer's internet and device. */
function SpeedNote({ busy }: { busy: boolean }) {
  return (
    <p
      role={busy ? "status" : undefined}
      className="flex items-start gap-2 text-xs text-muted-foreground"
    >
      <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      {busy
        ? "Working on it. This can take a little while depending on your internet and device, so please keep this page open."
        : "This can be slow at times, depending on your internet and device."}
    </p>
  );
}

export function GarmentAssistant({ source, onApply }: Props) {
  const [busy, setBusy] = useState<"check" | "caption" | null>(null);
  const [download, setDownload] = useState<number | null>(null);
  const [result, setResult] = useState<GarmentAnalysis | null>(null);
  const [caption, setCaption] = useState<{ text: string; onDevice: boolean | null } | null>(null);

  if (!garmentAiConfigured) return null;

  const options = {
    onDownload: (fraction: number) => setDownload(fraction < 1 ? fraction : null),
  };

  const attempt = async (task: "check" | "caption", work: () => Promise<void>) => {
    setBusy(task);
    try {
      await work();
    } catch (error) {
      console.error("[garment-ai]", error);
      if (task === "caption") setCaption(null);
      toast.error("The AI couldn't finish that. Please check your internet and try again.");
    } finally {
      setBusy(null);
      setDownload(null);
    }
  };

  const check = () =>
    attempt("check", async () => {
      setCaption(null);
      setResult(await analyzeGarment(source, options));
    });

  const draftCaption = (listing: GarmentAnalysis) =>
    attempt("caption", async () => {
      setCaption({ text: "", onDevice: null });
      setCaption(
        await writeCaption(listing, {
          ...options,
          onText: (text) => setCaption({ text, onDevice: null }),
        }),
      );
    });

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Caption copied");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.");
    }
  };

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="outline"
        className="h-11"
        disabled={busy !== null}
        onClick={check}
      >
        {busy === "check" ? <Loader2 className="animate-spin" /> : <ScanSearch />}
        {busy === "check"
          ? "Looking at your photo…"
          : onApply
            ? "Check photo & write listing"
            : "Check this photo"}
      </Button>
      <SpeedNote busy={busy !== null} />
      {download !== null && (
        <div className="space-y-1">
          <Progress value={download * 100} aria-label="Getting the AI ready" />
          <p className="text-xs text-muted-foreground">
            Getting the AI ready (first time only): {Math.floor(download * 100)}%
          </p>
        </div>
      )}
      {result && (
        <div role="status" className="glass space-y-3 rounded-2xl p-4 text-sm">
          <p className="flex items-center gap-2 font-medium">
            {result.readyForPhotoshoot ? (
              <Check className="h-4 w-4 shrink-0" />
            ) : (
              <TriangleAlert className="h-4 w-4 shrink-0" />
            )}
            {result.readyForPhotoshoot
              ? "Great photo for a photoshoot"
              : "A better photo would help"}
          </p>
          {result.tips.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {result.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          )}
          <div className="space-y-2 border-t pt-3">
            <p className="font-medium">{result.name}</p>
            <p className="text-muted-foreground">{result.description}</p>
            <div className="flex flex-wrap gap-2">
              {onApply && (
                <Button
                  type="button"
                  className="h-11"
                  onClick={() => onApply({ name: result.name, description: result.description })}
                >
                  Use this listing
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                className="h-11"
                disabled={busy !== null}
                onClick={() => draftCaption(result)}
              >
                {busy === "caption" ? <Loader2 className="animate-spin" /> : <MessageSquareText />}
                {busy === "caption" ? "Writing…" : "Write a social caption"}
              </Button>
            </div>
          </div>
          <SourceNote onDevice={result.onDevice} what="photo" />
          {caption && (
            <div className="space-y-2 border-t pt-3">
              <p className="whitespace-pre-wrap">{caption.text || "…"}</p>
              {caption.onDevice !== null && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11"
                    onClick={() => copy(caption.text)}
                  >
                    <Copy />
                    Copy caption
                  </Button>
                  <SourceNote onDevice={caption.onDevice} what="listing" />
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
