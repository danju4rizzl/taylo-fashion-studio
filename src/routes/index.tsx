import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Shirt, Sparkles, Store, Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/lib/theme";
import { money } from "@/lib/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Taylo — Your fashion brand, online in minutes" },
      { name: "description", content: "African fashion designers launch an online store in a few taps and create AI photoshoots of their designs on models." },
      { property: "og:title", content: "Taylo — Your fashion brand, online in minutes" },
      { property: "og:description", content: "Launch your store and create AI photoshoots of your designs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3">
      <nav className="glass-strong mx-auto flex max-w-5xl items-center justify-between rounded-full py-1.5 pl-5 pr-1.5">
        <Logo />
        <div className="hidden items-center gap-1 md:flex">
          <a href="#features" className="rounded-full px-4 py-2.5 text-sm hover:bg-accent">Features</a>
          <a href="#pricing" className="rounded-full px-4 py-2.5 text-sm hover:bg-accent">Pricing</a>
          <Link to="/auth" className="rounded-full px-4 py-2.5 text-sm hover:bg-accent">Log in</Link>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button asChild className="hidden sm:inline-flex">
            <Link to="/auth" search={{ mode: "signup" }}>Start your store</Link>
          </Button>
          <button aria-label="Menu" onClick={() => setOpen(!open)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-accent md:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="glass-strong page-enter mx-auto mt-2 flex max-w-5xl flex-col rounded-3xl p-2 md:hidden">
          <a onClick={() => setOpen(false)} href="#features" className="rounded-2xl px-4 py-3">Features</a>
          <a onClick={() => setOpen(false)} href="#pricing" className="rounded-2xl px-4 py-3">Pricing</a>
          <Link to="/auth" className="rounded-2xl px-4 py-3">Log in</Link>
          <Button asChild className="mt-1"><Link to="/auth" search={{ mode: "signup" }}>Start your store</Link></Button>
        </div>
      )}
    </header>
  );
}

const PRODUCTS = [
  { name: "Ọ̀ṣun Wrap Dress", price: 68000, img: "/images/product-1.jpg" },
  { name: "Eko Two-Piece", price: 85000, img: "/images/product-2.jpg" },
  { name: "Agbada Lite", price: 120000, img: "/images/product-3.jpg" },
  { name: "Kampala Kimono", price: 54000, img: "/images/product-4.jpg" },
];

function Landing() {
  return (
    <div className="overflow-x-hidden">
      <Nav />

      {/* Hero — always dark photography */}
      <section className="relative min-h-[100svh] bg-ink">
        <img src="/images/hero.jpg" alt="Model in a sculptural African print gown and headwrap" width={1600} height={1008} className="absolute inset-0 h-full w-full object-cover object-[70%_center] opacity-90" />
        <div className="bg-image-scrim absolute inset-0" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-32 md:grid-cols-[1.2fr_1fr] md:items-center md:pt-40">
          <div className="text-on-image page-enter">
            <p className="glass-dark mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs">
              <Sparkles className="h-3.5 w-3.5" /> AI photoshoots included
            </p>
            <h1 className="text-5xl leading-[1.02] sm:text-6xl md:text-7xl">Your fashion brand, online in minutes.</h1>
            <p className="mt-6 max-w-md text-lg opacity-75">
              Snap a photo of your design. Taylo dresses an AI model in it and puts it in your own store — ready to sell.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="inverse" className="bg-paper text-ink">
                <Link to="/auth" search={{ mode: "signup" }}>Start free <ArrowRight /></Link>
              </Button>
              <Button asChild size="lg" variant="glass-dark">
                <Link to="/s/$slug" params={{ slug: "adirehouse" }}>See examples</Link>
              </Button>
            </div>
          </div>

          <div className="glass-dark page-enter w-full rounded-3xl p-4 [animation-delay:150ms]">
            <div className="mb-3 flex items-center justify-between px-1 text-xs opacity-70">
              <span>taylo.shop/adirehouse</span>
              <span className="rounded-full border border-paper/20 px-2 py-0.5">Live</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {PRODUCTS.map((p) => (
                <div key={p.name} className="overflow-hidden rounded-2xl bg-paper/5">
                  <img src={p.img} alt={p.name} loading="lazy" width={896} height={1152} className="aspect-[4/5] w-full object-cover md:aspect-auto md:h-[clamp(120px,22vh,240px)]" />
                  <div className="p-2.5 text-xs">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="opacity-60">{money(p.price)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="features" className="relative mx-auto max-w-6xl px-5 py-24">
        <div className="blob animate-float -left-20 top-10 h-80 w-80" />
        <div className="blob animate-float right-0 bottom-0 h-96 w-96 [animation-delay:-6s]" />
        <h2 className="relative text-4xl sm:text-5xl">From fabric to photoshoot</h2>
        <p className="relative mt-3 max-w-lg text-muted-foreground">Three steps. No photographer, no studio, no website builder.</p>
        <div className="relative mt-12 grid gap-4 md:grid-cols-3">
          {[
            { icon: Shirt, t: "Upload your design", d: "Take a photo of your garment on a hanger or laid flat. That's all we need." },
            { icon: Sparkles, t: "AI dresses a model", d: "Pick a model and a look. In about a minute you get studio-quality photos." },
            { icon: Store, t: "Sell instantly", d: "Your design goes straight into your store with sizes, price, and checkout." },
          ].map((s, i) => (
            <div key={s.t} className="glass lift rounded-3xl p-7">
              <div className="flex items-center justify-between">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground"><s.icon className="h-5 w-5" /></div>
                <span className="text-sm text-muted-foreground">0{i + 1}</span>
              </div>
              <h3 className="mt-8 text-xl">{s.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Before / after */}
      <section className="bg-ink text-on-image">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <h2 className="text-4xl sm:text-5xl">One photo in. A full shoot out.</h2>
          <p className="mt-3 max-w-lg opacity-60">This is a real before and after. The left photo was taken on a phone.</p>
          <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-6">
            {[
              { img: "/images/garment-flat.jpg", label: "Before — your photo" },
              { img: "/images/product-1.jpg", label: "After — AI model" },
            ].map((x) => (
              <figure key={x.label} className="relative overflow-hidden rounded-3xl">
                <img src={x.img} alt={x.label} loading="lazy" width={896} height={1152} className="aspect-[4/5] w-full object-cover" />
                <figcaption className="glass-dark absolute bottom-3 left-3 rounded-full px-3 py-1.5 text-xs sm:text-sm">{x.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="relative mx-auto max-w-5xl px-5 py-24">
        <div className="blob animate-float left-1/3 top-20 h-[28rem] w-[28rem]" />
        <h2 className="relative text-center text-4xl sm:text-5xl">Simple pricing</h2>
        <p className="relative mt-3 text-center text-muted-foreground">Start free. Upgrade when you're selling a lot.</p>
        <div className="relative mt-12 grid gap-4 md:grid-cols-2">
          {[
            { name: "Pay-as-you-sell", price: "Free", sub: "5% per sale", feats: ["Your own store link", "10 AI photos to start", "Unlimited designs", "Card & bank transfer checkout"], cta: "Start free", dark: false },
            { name: "Pro", price: money(15000), sub: "per month · 2% per sale", feats: ["Lower fee on every sale", "200 AI photos every month", "Custom domain (yourbrand.com)", "Priority support"], cta: "Go Pro", dark: true },
          ].map((p) => (
            <div key={p.name} className={`lift rounded-3xl p-8 ${p.dark ? "bg-inverse text-inverse-foreground shadow-soft" : "glass"}`}>
              <h3 className="text-lg">{p.name}</h3>
              <p className="mt-6 text-5xl font-semibold tracking-tight">{p.price}</p>
              <p className="mt-1 text-sm opacity-60">{p.sub}</p>
              <ul className="mt-8 space-y-3 text-sm">
                {p.feats.map((f) => (
                  <li key={f} className="flex gap-3"><Check className="h-4 w-4 shrink-0" />{f}</li>
                ))}
              </ul>
              <Button asChild className="mt-8 w-full" variant={p.dark ? "inverse" : "default"} size="lg">
                <Link to="/auth" search={{ mode: "signup" }} className={p.dark ? "!bg-background !text-foreground" : ""}>{p.cta}</Link>
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <h2 className="text-4xl sm:text-5xl">Loved by designers</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { q: "I used to pay ₦150k for one shoot. Now I make new photos every week from my phone.", n: "Temi A.", b: "Adire House, Lagos" },
            { q: "My store was live before my tea got cold. Customers pay me directly.", n: "Wanjiru K.", b: "Kitenge Co., Nairobi" },
            { q: "The AI models look like my real customers. Sales doubled in a month.", n: "Kwame O.", b: "Kente Studio, Accra" },
          ].map((t) => (
            <figure key={t.n} className="glass lift rounded-3xl p-7">
              <blockquote className="text-lg leading-snug">"{t.q}"</blockquote>
              <figcaption className="mt-6 text-sm"><span className="font-medium">{t.n}</span> <span className="text-muted-foreground">· {t.b}</span></figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-3 pb-3">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[28px] bg-ink text-on-image">
          <img src="/images/product-3.jpg" alt="" loading="lazy" width={896} height={1152} className="absolute inset-0 h-full w-full object-cover opacity-40" />
          <div className="relative px-6 py-20 text-center">
            <h2 className="mx-auto max-w-2xl text-4xl sm:text-5xl">Your next collection deserves a store.</h2>
            <Button asChild size="lg" className="mt-8 bg-paper text-ink">
              <Link to="/auth" search={{ mode: "signup" }}>Start your store <ArrowRight /></Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-12 text-sm text-muted-foreground sm:flex-row sm:items-center">
        <Logo className="text-foreground" />
        <div className="flex gap-6">
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
          <Link to="/auth">Log in</Link>
        </div>
        <p>© 2026 Taylo. Made in Lagos.</p>
      </footer>
    </div>
  );
}
