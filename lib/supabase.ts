import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Two server-only Supabase clients:
//  - anonClient: public/anon key. Used for the student-facing flow (reading
//    rooms/slots, calling the create_booking RPC). Relies on RLS + the RPC's
//    own internal checks — safe even though the key is "publishable" in
//    principle, because we never send it to the browser.
//  - adminClient: service_role key. Bypasses RLS entirely. Used only by
//    admin API routes (after the admin session cookie has been verified)
//    and the cron slot-generation route.
//
// Neither of these should ever be imported from a "use client" component.

let anonClient: SupabaseClient | null = null;
let adminClient: SupabaseClient | null = null;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. See .env.example.`
    );
  }
  return value;
}

export function getAnonClient(): SupabaseClient {
  if (!anonClient) {
    const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
    const key = requireEnv("SUPABASE_ANON_KEY");
    anonClient = createClient(url, key, {
      auth: { persistSession: false },
    });
  }
  return anonClient;
}

export function getAdminClient(): SupabaseClient {
  if (!adminClient) {
    const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
    const key = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
    adminClient = createClient(url, key, {
      auth: { persistSession: false },
    });
  }
  return adminClient;
}
