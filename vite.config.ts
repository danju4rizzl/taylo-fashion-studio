// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Local dev only: Vite lets real environment variables beat .env files, so a SUPABASE_* / VITE_SUPABASE_*
// value leaked from the shell or editor (e.g. another project's) silently points the app at the wrong
// Supabase project. In dev, make .env win for those keys. Builds/deploys are untouched.
let appCheckDebugToken = "";
if (process.env["NODE_ENV"] !== "production" && !process.argv.some((a) => a === "build")) {
  if (existsSync(".env")) {
    for (const [key, value] of Object.entries(parseEnv(readFileSync(".env", "utf8")))) {
      if (/^(VITE_)?SUPABASE_/.test(key) && value) process.env[key] = value;
      // Server-only keys: .env values aren't otherwise exposed to process.env for the dev server.
      if (/^(GOOGLE_API_KEY|GEMINI_API_KEY|RESEND_API_KEY)$/.test(key) && value) process.env[key] = value;
      // No VITE_ prefix on purpose, so builds can't publish it; `define` below passes it to dev only.
      if (key === "FIREBASE_APPCHECK_DEBUG_TOKEN" && value) appCheckDebugToken = value;
    }
  }
}

export default defineConfig({
  vite: { define: { __APPCHECK_DEBUG_TOKEN__: JSON.stringify(appCheckDebugToken) } },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
