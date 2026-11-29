import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { Skeleton } from "@/components/ui/skeleton";

/** Announces loading once to screen readers; the shapes themselves are hidden from them. */
function Loading({ label = "Loading", className = "", children }: { label?: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}…</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

const Title = ({ wide = false }: { wide?: boolean }) => <Skeleton className={`h-9 rounded-full sm:h-10 ${wide ? "w-64" : "w-40"} max-w-full`} />;
const Card = ({ className = "", children }: { className?: string; children?: ReactNode }) => (
  <div className={`glass rounded-3xl p-5 ${className}`}>{children}</div>
);
const Line = ({ className = "w-full" }: { className?: string }) => <Skeleton className={`h-4 rounded-full ${className}`} />;

/** First load of the signed-in app, before the dashboard shell exists. */
export function LoadingScreen({ label = "Getting your studio ready" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="relative grid min-h-screen place-items-center overflow-clip bg-background px-4">
      <div className="blob animate-float -left-40 top-0 h-[36rem] w-[36rem]" />
      <div className="blob animate-float -right-40 bottom-0 h-[36rem] w-[36rem] [animation-delay:-8s]" />
      <div className="glass relative flex flex-col items-center gap-5 rounded-3xl px-10 py-8 text-center">
        <Logo />
        <div className="h-1 w-40 overflow-hidden rounded-full bg-primary/10" aria-hidden="true">
          <div className="loading-bar h-full w-1/3 rounded-full bg-primary" />
        </div>
        <p className="text-sm text-muted-foreground">{label}…</p>
      </div>
    </div>
  );
}

/** Generic fallback for any page without its own skeleton. */
export function PageSkeleton() {
  return (
    <Loading className="space-y-6 py-2">
      <Title />
      <Line className="w-2/3 max-w-md" />
      <Card className="space-y-3"><Line /><Line className="w-5/6" /><Line className="w-1/2" /></Card>
    </Loading>
  );
}

export function HomeSkeleton() {
  return (
    <Loading label="Loading your dashboard">
      <Title wide />
      <Line className="mt-3 w-56 max-w-full" />
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <Card key={i} className="space-y-3"><Line className="w-1/2" /><Skeleton className="h-8 w-2/3 rounded-full" /></Card>)}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }, (_, i) => <Card key={i} className="flex flex-col items-center gap-2 p-4"><Skeleton className="h-5 w-5 rounded-full" /><Line className="w-3/4" /></Card>)}
      </div>
      <Skeleton className="mt-8 h-6 w-36 rounded-full" />
      <div className="glass mt-4 divide-y divide-border rounded-3xl">
        {Array.from({ length: 3 }, (_, i) => <div key={i} className="flex items-center justify-between gap-4 p-4"><div className="flex-1 space-y-2"><Line className="w-1/2" /><Line className="w-1/3" /></div><Skeleton className="h-6 w-16 rounded-full" /></div>)}
      </div>
    </Loading>
  );
}

const ProductTile = () => (
  <div className="glass overflow-hidden rounded-3xl">
    <Skeleton className="aspect-[4/5] rounded-none" />
    <div className="space-y-2 p-3"><Line className="w-3/4" /><Line className="w-1/3" /></div>
  </div>
);

export function DesignsSkeleton() {
  return (
    <Loading label="Loading your designs">
      <div className="flex items-center justify-between gap-3"><Title /><Skeleton className="h-10 w-36 rounded-full" /></div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row"><Skeleton className="h-11 flex-1 rounded-full" /><Skeleton className="h-11 w-full rounded-full sm:w-56" /></div>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <ProductTile key={i} />)}</div>
    </Loading>
  );
}

export function StudioSkeleton() {
  return (
    <Loading label="Loading Photo Studio">
      <Title wide />
      <Line className="mt-3 w-72 max-w-full" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="min-w-0">
          <Skeleton className="mb-4 h-6 w-40 rounded-full" />
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />)}</div>
          <div className="mb-4 mt-8 flex items-center justify-between gap-3"><Skeleton className="h-6 w-44 rounded-full" /><Skeleton className="h-10 w-40 rounded-full" /></div>
          <div className="space-y-3">{Array.from({ length: 3 }, (_, i) => <Card key={i} className="space-y-3 p-4"><Line className="w-1/4" /><div className="flex gap-2">{Array.from({ length: 4 }, (_, j) => <Skeleton key={j} className="h-11 flex-1 rounded-full" />)}</div></Card>)}</div>
          <Skeleton className="mt-6 h-12 w-56 rounded-full" />
        </div>
        <Skeleton className="aspect-[4/5] w-full rounded-3xl" />
      </div>
    </Loading>
  );
}

export function OrdersSkeleton() {
  return (
    <Loading label="Loading your orders">
      <Title />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Card key={i}>
            <div className="flex items-start justify-between gap-4"><div className="flex-1 space-y-2"><Line className="w-1/3" /><Line className="w-1/2" /></div><Skeleton className="h-6 w-20 rounded-full" /></div>
            <div className="mt-4 flex gap-2">{Array.from({ length: 4 }, (_, j) => <Skeleton key={j} className="h-9 flex-1 rounded-full" />)}</div>
          </Card>
        ))}
      </div>
    </Loading>
  );
}

export function StoreSkeleton() {
  return (
    <Loading label="Loading your store">
      <div className="flex items-center justify-between gap-3"><Title wide /><Skeleton className="h-10 w-32 rounded-full" /></div>
      <Card className="mt-6 flex items-center justify-between gap-4"><div className="flex-1 space-y-2"><Line className="w-1/3" /><Line className="w-1/2" /></div><Skeleton className="h-6 w-11 rounded-full" /></Card>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="space-y-6">
          <Card className="p-6"><Skeleton className="h-6 w-32 rounded-full" /><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-[4/3] rounded-2xl" />)}</div></Card>
          <Card className="space-y-4 p-6"><Skeleton className="h-6 w-28 rounded-full" />{Array.from({ length: 3 }, (_, i) => <div key={i} className="space-y-2"><Line className="w-24" /><Skeleton className="h-11 rounded-xl" /></div>)}</Card>
        </div>
        <Card className="p-4"><Skeleton className="aspect-[3/4] rounded-2xl" /></Card>
      </div>
    </Loading>
  );
}

export function SettingsSkeleton() {
  return (
    <Loading label="Loading your settings" className="space-y-4">
      <Title />
      {[2, 1, 3].map((fields, i) => (
        <Card key={i} className="space-y-4 p-6">
          <Skeleton className="h-6 w-32 rounded-full" />
          {Array.from({ length: fields }, (_, j) => <div key={j} className="space-y-2"><Line className="w-28" /><Skeleton className="h-11 rounded-xl" /></div>)}
        </Card>
      ))}
    </Loading>
  );
}

/** Public photo gallery. */
export function GallerySkeleton() {
  return (
    <Loading label="Loading the gallery" className="mx-auto max-w-6xl px-4 py-10">
      <Line className="mb-3 w-48" />
      <Title wide />
      <div className="mt-8 columns-2 gap-3 sm:columns-3 lg:columns-4">
        {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className={`mb-3 w-full break-inside-avoid rounded-3xl ${i % 3 === 0 ? "aspect-[3/4]" : "aspect-[4/5]"}`} />)}
      </div>
    </Loading>
  );
}

/** A designer's public store, used while it loads on the client. */
export function StorefrontSkeleton() {
  return (
    <Loading label="Loading the store" className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between gap-3"><Skeleton className="h-10 w-40 rounded-full" /><Skeleton className="h-11 w-11 rounded-full" /></div>
      <Skeleton className="mt-8 aspect-[3/1] w-full rounded-3xl" />
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <ProductTile key={i} />)}</div>
    </Loading>
  );
}
