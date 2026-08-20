"use client";

import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase client for use in Client Components. Uses the public URL + anon
 * key (safe to expose — access is governed by RLS) and persists the session
 * in the browser via cookies so the server (middleware, Server Components,
 * Route Handlers) can read it too.
 */
export function getBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
