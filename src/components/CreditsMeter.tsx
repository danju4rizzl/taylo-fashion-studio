import { useQuery } from "@tanstack/react-query";
import { Progress } from "@/components/ui/progress";
import { subscriptionQuery } from "@/lib/data";

/** What each plan starts with. Referral credits can push the balance above it. */
const ALLOWANCE = { pro: 200, free: 10 };

/** Remaining AI photos as a bar. `compact` fits the collapsed sidebar. */
export function CreditsMeter({ compact = false }: { compact?: boolean }) {
  const { data: sub } = useQuery(subscriptionQuery);
  if (!sub) return null;
  const left = sub.ai_credits;
  const total = Math.max(sub.plan === "pro" ? ALLOWANCE.pro : ALLOWANCE.free, left);
  const label = `${left} of ${total} AI photos left`;

  return (
    <div title={label} className={compact ? "w-11 text-center" : "w-full"}>
      <p className={`mb-1 text-xs ${compact ? "font-medium" : "flex justify-between gap-2"}`}>
        {compact ? (
          left
        ) : (
          <>
            <span>AI photos</span>
            <span className="font-medium">
              {left} of {total} left
            </span>
          </>
        )}
      </p>
      <Progress value={(left / total) * 100} aria-label={label} className="h-1.5" />
    </div>
  );
}
