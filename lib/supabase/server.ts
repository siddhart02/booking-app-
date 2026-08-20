import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/**
 * Supabase client for use in Server Components, Route Handlers, and Server
 * Actions. Reads/writes the session from/to the request's cookies, and — for
 * anything that runs after the session is established — calls Postgres as
 * the logged-in user, so `auth.uid()` resolves correctly in RLS policies and
 * SECURITY DEFINER RPCs (e.g. create_booking).
 *
 * In a Server Component, cookies() is read-only, so the `set`/`remove`
 * callbacks are no-ops there — that's fine, because middleware already
 * refreshes the session cookie on every request.
 */
export function getServerClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: Record<string, unknown>) {
          try {
            cookieStore.set(name, value, options);
          } catch {
            // Called from a Server Component — middleware handles refresh.
          }
        },
        remove(name: string, options: Record<string, unknown>) {
          try {
            cookieStore.set(name, "", { ...options, maxAge: 0 });
          } catch {
            // Called from a Server Component — middleware handles refresh.
          }
        },
      },
    }
  );
}
