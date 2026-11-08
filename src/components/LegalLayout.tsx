import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/lib/theme";

export const LEGAL_CONTACT_EMAIL = "support@taylo.shop";
export const LEGAL_UPDATED = "8 November 2026";

export function LegalLayout({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Logo />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-10">
        <Button asChild variant="ghost" className="mb-6">
          <Link to="/"><ArrowLeft />Home</Link>
        </Button>
        <p className="mb-2 text-sm text-muted-foreground">Last updated {LEGAL_UPDATED}</p>
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{intro}</p>
        <div className="mt-10 space-y-10 leading-relaxed [&_h2]:mb-3 [&_h2]:text-2xl [&_li]:mt-1.5 [&_p+p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6 [&_a]:underline">
          {children}
        </div>
      </main>
      <footer className="mx-auto flex max-w-3xl flex-col items-start justify-between gap-4 border-t px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center">
        <p>© 2026 Taylo. Made in Lagos.</p>
        <div className="flex gap-6">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>
      </footer>
    </div>
  );
}
