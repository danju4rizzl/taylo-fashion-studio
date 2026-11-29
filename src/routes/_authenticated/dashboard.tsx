import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Home, Shirt, Sparkles, ShoppingBag, Store, Settings, LogOut, ExternalLink, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { myStoreQuery } from "@/lib/data";
import { ReferralPromo, resetReferralPromo } from "@/components/ReferralPromo";
import { CreditsMeter } from "@/components/CreditsMeter";
import { LoadingScreen } from "@/components/PageSkeletons";

export const Route = createFileRoute("/_authenticated/dashboard")({
  beforeLoad: async ({ context }) => {
    const store = await context.queryClient.fetchQuery(myStoreQuery);
    if (!store) throw redirect({ to: "/onboarding" });
    return { store };
  },
  head: () => ({ meta: [{ title: "Dashboard — Taylo" }, { name: "description", content: "Manage your Taylo store." }, { property: "og:title", content: "Dashboard \u2014 Taylo" }, { property: "og:description", content: "Manage your Taylo store." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  // Only on first load; later page changes keep the sidebar and show a page skeleton.
  pendingComponent: () => <LoadingScreen />,
  component: DashboardLayout,
});

export const NAV = [
  { to: "/dashboard", label: "Home", icon: Home, exact: true },
  { to: "/dashboard/designs", label: "Designs", icon: Shirt },
  { to: "/dashboard/studio", label: "Photo Studio", icon: Sparkles },
  { to: "/dashboard/orders", label: "Orders", icon: ShoppingBag },
  { to: "/dashboard/store", label: "Store", icon: Store },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
] as const;

function DashboardLayout() {
  const { store } = Route.useRouteContext();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  // Read after mount: storage doesn't exist during server rendering.
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("taylo.sidebar-collapsed") === "1");
    } catch {
      // storage blocked: the sidebar starts open
    }
  }, []);
  const toggleSidebar = () => {
    setCollapsed(!collapsed);
    try {
      localStorage.setItem("taylo.sidebar-collapsed", collapsed ? "0" : "1");
    } catch {
      // not remembered
    }
  };
  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    resetReferralPromo();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="relative min-h-screen overflow-clip">
      <div className="blob animate-float -left-40 top-0 h-[36rem] w-[36rem]" />
      <div className="blob animate-float -right-40 bottom-0 h-[36rem] w-[36rem] [animation-delay:-8s]" />

      {/* Desktop sidebar */}
      <aside className={`glass fixed inset-y-3 left-3 z-20 hidden flex-col rounded-3xl py-4 transition-[width] duration-300 lg:flex ${collapsed ? "w-20 items-center px-2" : "w-60 px-4"}`}>
        <div className={`flex items-center gap-2 ${collapsed ? "justify-center" : "justify-between"}`}>
          {!collapsed && <Logo className="px-2 py-1" />}
          <button onClick={toggleSidebar} aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-accent">
            {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>
        </div>
        {!collapsed && (
          <div className="mt-5 rounded-2xl border border-border p-3">
            <p className="truncate text-sm font-medium">{store.name}</p>
            <a href={`/s/${store.slug}`} target="_blank" rel="noreferrer" className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
              taylo.shop/{store.slug} <ExternalLink className="h-3 w-3" />
            </a>
            <div className="mt-3 border-t border-border pt-2"><CreditsMeter /></div>
          </div>
        )}
        {collapsed && <div className="mt-3"><CreditsMeter compact /></div>}
        <nav className={`mt-5 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto ${collapsed ? "items-center" : ""}`}>
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: "exact" in n }} aria-label={n.label} title={collapsed ? n.label : undefined}
              className={`flex h-11 items-center gap-3 rounded-full text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground ${collapsed ? "w-11 justify-center" : "px-4"}`}
              activeProps={{ className: "!bg-primary !text-primary-foreground" }}>
              <n.icon className="h-4 w-4 shrink-0" />{!collapsed && n.label}
            </Link>
          ))}
        </nav>
        {!collapsed && <ReferralPromo />}
        <div className="flex items-center justify-between">
          <button onClick={signOut} aria-label="Log out" title="Log out" className={`cursor-pointer flex h-11 items-center gap-2 rounded-full text-sm text-muted-foreground hover:bg-accent hover:text-foreground ${collapsed ? "w-11 justify-center" : "px-4"}`}><LogOut className="h-4 w-4" />{!collapsed && "Log out"}</button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="glass-strong sticky top-0 z-20 flex items-center justify-between px-4 py-2 lg:hidden">
        <Logo />
        <div className="flex items-center">
          <button onClick={signOut} aria-label="Log out" className="cursor-pointer grid h-11 w-11 place-items-center rounded-full hover:bg-accent"><LogOut className="h-4 w-4" /></button>
        </div>
      </header>

      <div className="relative px-4 pt-3 lg:hidden"><CreditsMeter /></div>

      <main className={`relative px-4 pb-32 pt-6 transition-[margin] duration-300 lg:px-10 lg:pb-12 lg:pt-10 ${collapsed ? "lg:ml-24" : "lg:ml-64"}`}>
        <div className={`mx-auto ${collapsed ? "max-w-6xl" : "max-w-5xl"}`}><Outlet /></div>
      </main>

      {/* Mobile bottom tabs */}
      <nav className="glass-strong fixed inset-x-2 bottom-2 z-20 grid grid-cols-6 rounded-3xl p-1 lg:hidden">
        {NAV.map((n) => (
          <Link key={n.to} to={n.to} activeOptions={{ exact: "exact" in n }}
            className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[10px] text-muted-foreground transition active:scale-95"
            activeProps={{ className: "!bg-primary !text-primary-foreground" }}>
            <n.icon className="h-5 w-5" />{n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
