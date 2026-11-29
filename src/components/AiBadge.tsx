import { Sparkles } from "lucide-react";

/** Tells shoppers a photo was made with Taylo's AI Photo Studio. Place inside a `relative` box. */
export function AiBadge({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <span role="img" aria-label="AI-generated photo" title="This photo was made with AI. The real garment is the same design."
      className={`glass-strong pointer-events-none absolute z-10 flex items-center gap-1 rounded-full font-medium ${compact ? "bottom-1 left-1 px-1.5 py-0.5 text-[9px]" : "bottom-2.5 left-2.5 px-2 py-0.5 text-[11px]"} ${className}`}>
      <Sparkles className={compact ? "h-2.5 w-2.5" : "h-3 w-3"} aria-hidden />AI{compact ? "" : " photo"}
    </span>
  );
}
