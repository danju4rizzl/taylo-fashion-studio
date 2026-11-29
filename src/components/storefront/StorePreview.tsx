import { useEffect, useRef, useState } from "react";
import { Lock, Monitor, ShoppingBag, Smartphone } from "lucide-react";
import { StorefrontHome, type StorefrontProduct, type StorefrontStore } from "./StorefrontHome";
import type { LayoutId } from "@/lib/store-layouts";

type Props = {
  store: StorefrontStore & { logo_url: string | null; announcement: string | null };
  products: readonly StorefrontProduct[];
  layout: LayoutId;
  theme: string;
  /** Shown over the preview when a free user is trying a Pro layout. */
  proPreview?: boolean;
  height?: number;
};

const WIDTH = { phone: 390, desktop: 1200 } as const;

/** A live, scaled-down copy of the storefront. Costs nothing and saves nothing. */
export function StorePreview({ store, products, layout, theme, proPreview = false, height = 620 }: Props) {
  const [device, setDevice] = useState<keyof typeof WIDTH>("phone");
  const outer = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);
  useEffect(() => {
    const el = outer.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setAvailable(entry?.contentRect.width ?? 0));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const logical = WIDTH[device];
  const scale = available ? Math.min(1, available / logical) : 1;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Live preview</p>
        <div className="glass flex rounded-full p-1" role="group" aria-label="Preview size">
          {(["phone", "desktop"] as const).map((d) => (
            <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)}
              className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-xs transition ${device === d ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
              {d === "phone" ? <Smartphone className="h-3.5 w-3.5" /> : <Monitor className="h-3.5 w-3.5" />}
              {d === "phone" ? "Phone" : "Computer"}
            </button>
          ))}
        </div>
      </div>
      <div ref={outer} className="w-full">
        <div className="relative mx-auto overflow-hidden rounded-[1.75rem] border border-border shadow-sm" style={{ width: logical * scale, height }}>
          {proPreview && (
            <span className="glass-strong absolute right-3 top-3 z-40 flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"><Lock className="h-3 w-3" />Pro preview</span>
          )}
          <div className={theme === "dark" ? "dark" : ""}>
            <div aria-hidden className="overflow-y-auto overflow-x-hidden bg-background text-foreground"
              style={{ width: logical, height: height / scale, transform: `scale(${scale})`, transformOrigin: "top left" }}>
              {store.announcement && <p className="bg-inverse px-4 py-2 text-center text-xs text-inverse-foreground">{store.announcement}</p>}
              <div className="sticky top-0 z-30 px-3 pt-3">
                <div className="glass-strong mx-auto flex max-w-6xl items-center justify-between rounded-full py-1.5 pl-5 pr-1.5">
                  <span className="flex items-center gap-2 font-semibold tracking-tight">
                    {store.logo_url && <img src={store.logo_url} alt="" className="h-8 w-8 rounded-full object-cover" />}
                    {store.name || "Your brand"}
                  </span>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground"><ShoppingBag className="h-4 w-4" /></span>
                </div>
              </div>
              <StorefrontHome key={layout} store={store} products={products} layout={layout} preview />
              <p className="mx-auto max-w-6xl px-5 py-12 text-center text-xs text-muted-foreground">{store.name} · Powered by Taylo</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
