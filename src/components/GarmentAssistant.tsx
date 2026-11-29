import { useState } from "react";
import { Check, Cloud, Cpu, Loader2, ScanSearch, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { analyzeGarment, garmentAiConfigured, type GarmentAnalysis } from "@/lib/garment-ai";

type Props = {
  /** The design photo. Give this component a `key` per photo so results reset. */
  source: Blob | string;
  /** When set, the designer can copy the suggested listing into their form. */
  onApply?: (listing: { name: string; description: string }) => void;
};

export function GarmentAssistant({ source, onApply }: Props) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<GarmentAnalysis | null>(null);

  if (!garmentAiConfigured) return null;

  const run = async () => {
    setBusy(true);
    try {
      setResult(await analyzeGarment(source));
    } catch (error) {
      console.error("[garment-ai]", error);
      toast.error("We couldn't check that photo. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <Button type="button" variant="outline" className="h-11" disabled={busy} onClick={run}>
        {busy ? <Loader2 className="animate-spin" /> : <ScanSearch />}
        {busy
          ? "Looking at your photo…"
          : onApply
            ? "Check photo & write listing"
            : "Check this photo"}
      </Button>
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
          {onApply && (
            <div className="space-y-2 border-t pt-3">
              <p className="font-medium">{result.name}</p>
              <p className="text-muted-foreground">{result.description}</p>
              <Button
                type="button"
                className="h-11"
                onClick={() => onApply({ name: result.name, description: result.description })}
              >
                Use this listing
              </Button>
            </div>
          )}
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            {result.onDevice ? (
              <Cpu className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Cloud className="h-3.5 w-3.5 shrink-0" />
            )}
            {result.onDevice
              ? "Checked on your device. The AI did not upload this photo."
              : "Checked by Google AI in the cloud."}
          </p>
        </div>
      )}
    </div>
  );
}
