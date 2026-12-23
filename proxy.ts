import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

/** Tope de espera: supabase-js reintenta hasta 30 s si el servicio no responde. */
const REFRESH_TIMEOUT_MS = 5000;

/** Refresca la sesión de Supabase y propaga sus cookies. No protege rutas. */
export async function proxy(request: NextRequest) {
  const env = getSupabaseEnv();
  if (!env) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const supabase = createServerClient(env.url, env.key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet, headers) => {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          // Evita que un CDN guarde una respuesta con cookies de sesión.
          for (const [key, value] of Object.entries(headers)) {
            response.headers.set(key, value);
          }
        },
      },
    });
    // No ejecutar nada entre crear el cliente y getClaims(): refresca el token.
    await Promise.race([
      supabase.auth.getClaims(),
      new Promise((resolve) => {
        timer = setTimeout(resolve, REFRESH_TIMEOUT_MS);
      }),
    ]);
  } catch (error) {
    console.error("[proxy] No se pudo refrescar la sesión:", error);
  } finally {
    clearTimeout(timer);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3)$).*)",
  ],
};
