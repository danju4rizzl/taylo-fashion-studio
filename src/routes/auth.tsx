import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/lib/theme";
import { cleanReferralCode, storeReferral } from "@/lib/referral";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup"; ref?: string } => {
    const ref = cleanReferralCode(s["ref"]);
    return { ...(s["mode"] === "signup" || ref ? { mode: "signup" as const } : {}), ...(ref ? { ref } : {}) };
  },
  head: () => ({
    meta: [
      { title: "Log in or sign up — Taylo" },
      { name: "description", content: "Sign in to manage your Taylo fashion store." },
      { property: "og:title", content: "Log in — Taylo" },
      { property: "og:description", content: "Sign in to manage your Taylo fashion store." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode, ref } = Route.useSearch();
  const [signup, setSignup] = useState(mode === "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    storeReferral(ref);
  }, [ref]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) navigate({ to: "/dashboard", replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (signup) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin + "/dashboard", data: { full_name: name, ...(ref ? { ref } : {}) } },
      });
      if (error) toast.error(error.message);
      else setSent(true);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error(error.message);
    }
    setBusy(false);
  };

  const google = async () => {
    const r = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin + "/auth" } });
    if (r.error) toast.error("Google sign-in didn't work. Please try again.");
  };

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden px-4 py-16">
      <div className="blob animate-float -left-24 -top-24 h-[30rem] w-[30rem]" />
      <div className="blob animate-float -bottom-32 -right-20 h-[34rem] w-[34rem] [animation-delay:-7s]" />
      <div className="absolute left-5 top-5"><Logo /></div>
      <div className="absolute right-4 top-4"><ThemeToggle /></div>

      <div className="glass page-enter relative w-full max-w-sm rounded-3xl p-7">
        {sent ? (
          <div className="text-center">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full border border-border text-2xl">✉︎</div>
            <h1 className="text-2xl">Check your email</h1>
            <p className="mt-2 text-sm text-muted-foreground">We sent a link to {email}. Tap it to finish creating your account.</p>
          </div>
        ) : (
          <>
            <h1 className="text-3xl">{signup ? "Create your store" : "Welcome back"}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{signup ? "Free to start. No card needed." : "Log in to your Taylo store."}</p>

            <Button type="button" variant="outline" className="mt-6 w-full bg-accent/70 hover:bg-accent" onClick={google}>
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden><path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.66-5.85-5.95S8.78 6.28 12 6.28c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.68 3.74 14.55 2.8 12 2.8 6.92 2.8 2.8 6.92 2.8 12s4.12 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.99 0-.6-.07-1.06-.15-1.51z" /></svg>
              Continue with Google
            </Button>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><div className="h-px flex-1 bg-border" />or<div className="h-px flex-1 bg-border" /></div>

            <form onSubmit={submit} className="space-y-4">
              {signup && (
                <div className="space-y-1.5">
                  <Label htmlFor="name">Your name</Label>
                  <Input id="name" className="h-11 rounded-xl" value={name} onChange={(e) => setName(e.target.value)} placeholder="Temi Adeyemi" />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required className="h-11 rounded-xl" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@brand.com" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pw">Password</Label>
                <Input id="pw" type="password" required minLength={6} className="h-11 rounded-xl" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? "One moment…" : signup ? "Create account" : "Log in"}</Button>
            </form>
            <p className="mt-5 text-center text-sm text-muted-foreground">
              {signup ? "Already have a store?" : "New to Taylo?"}{" "}
              <button className="font-medium text-foreground underline-offset-4 hover:underline" onClick={() => setSignup(!signup)}>
                {signup ? "Log in" : "Create one"}
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
