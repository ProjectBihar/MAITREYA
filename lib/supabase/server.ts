import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export function createClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },

        set(name: string, value: string, options) {
          try {
            cookieStore.set({
              name,
              value,
              ...options,
            });
          } catch {
            // Cookie updates may be handled by middleware when required.
          }
        },

        remove(name: string, options) {
          try {
            cookieStore.set({
              name,
              value: "",
              ...options,
            });
          } catch {
            // Cookie updates may be handled by middleware when required.
          }
        },
      },
    }
  );
}