/** Configuración pública de Supabase; null si falta alguna variable (la app sigue como invitado). */
export function getSupabaseEnv(): { url: string; key: string } | null {
  // Referencias literales: Next las reemplaza en el build del cliente.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}
