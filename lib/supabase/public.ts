import { createClient } from "@supabase/supabase-js";

/*
 * Cookie-free Supabase client for PUBLIC read paths.
 *
 * Why it exists: lib/supabase/server.ts binds cookies() for auth
 * sessions — which opts every Server Component that uses it into
 * DYNAMIC rendering. Public pages never need a session, so they use
 * this client instead and become cacheable/ISR-friendly.
 *
 * Same publishable key; RLS applies identically. Never use this on
 * admin/auth surfaces.
 */
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
