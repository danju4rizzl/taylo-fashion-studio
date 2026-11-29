import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { LoadingScreen } from "@/components/PageSkeletons";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  // Shown while sign-in is checked, before any layout exists.
  pendingComponent: () => <LoadingScreen />,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: () => <Outlet />,
});
