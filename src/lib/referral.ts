import { supabase } from "@/integrations/supabase/client";

const KEY = "taylo_ref";

/** Referral codes are 8 hex chars; anything else is ignored. */
export function cleanReferralCode(raw: unknown): string | undefined {
  const c = String(raw ?? "").trim().toUpperCase();
  return /^[A-Z0-9]{4,16}$/.test(c) ? c : undefined;
}

export function storeReferral(code: string | undefined) {
  if (!code) return;
  try {
    localStorage.setItem(KEY, code);
  } catch {
    /* storage can be unavailable (private mode) */
  }
}

export function clearStoredReferral() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Google sign-in can't carry the code in user metadata, so attach it after login. Safe to call repeatedly. */
export async function applyStoredReferral() {
  let code: string | null = null;
  try {
    code = localStorage.getItem(KEY);
  } catch {
    return;
  }
  if (!code) return;
  await supabase.rpc("apply_referral", { _code: code });
  clearStoredReferral();
}

export function referralLink(code: string) {
  return `${window.location.origin}/auth?mode=signup&ref=${encodeURIComponent(code)}`;
}
