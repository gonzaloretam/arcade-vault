import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

/** Cliente para el navegador (singleton de @supabase/ssr); null sin configuración. */
export function createClient(): SupabaseClient<Database> | null {
  const env = getSupabaseEnv();
  return env && createBrowserClient<Database>(env.url, env.key);
}
