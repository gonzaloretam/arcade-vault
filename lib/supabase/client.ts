import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/env";

/** Cliente para el navegador (singleton de @supabase/ssr); null sin configuración. */
export function createClient(): SupabaseClient | null {
  const env = getSupabaseEnv();
  return env && createBrowserClient(env.url, env.key);
}
