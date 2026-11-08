import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Gift, X } from "lucide-react";

const DISMISS_KEY = "taylo_referral_promo_dismissed";

/** Dismissal lasts for the current login session only; signOut clears it so it returns next login. */
export function resetReferralPromo() {
  try {
    sessionStorage.removeItem(DISMISS_KEY);
  } catch {
    /* storage can be unavailable */
  }
}

/**
 * Sidebar referral card (sits above "Log out") plus a side popup that shows once per login
 * until the user closes it.
 */
export function ReferralPromo() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!sessionStorage.getItem(DISMISS_KEY)) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  const dismiss = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="relative mb-2">
      <Link
        to="/dashboard/settings"
        onClick={dismiss}
        className="block rounded-2xl border border-border p-3 text-left transition hover:bg-accent"
      >
        <span className="flex items-center gap-2 text-sm font-medium">
          <Gift className="h-4 w-4" />
          Earn free AI credits
        </span>
        <span className="mt-1 block text-xs text-muted-foreground">
          10 credits for every designer you refer who publishes a store.
        </span>
      </Link>

      {open && (
        <div
          role="dialog"
          aria-label="Refer a designer"
          className="bg-white absolute bottom-0 left-full z-30 ml-4 w-72 rounded-2xl p-5 shadow-xl"
        >
          <button
            onClick={dismiss}
            aria-label="Close"
            className="absolute right-3 top-3 grid h-7 w-7 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
          <p className="pr-6 text-base font-medium">Spread the word</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Share your referral link. When a fashion designer you invite publishes their first store, you get 10 AI credits.
          </p>
          <Link
            to="/dashboard/settings"
            onClick={dismiss}
            className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground"
          >
            Get my link
          </Link>
        </div>
      )}
    </div>
  );
}
