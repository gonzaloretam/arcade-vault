import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Retorno de OAuth. Sin `code` si el usuario cancela en el proveedor. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  let ok = false;

  if (code) {
    try {
      const supabase = await createClient();
      const result = await supabase?.auth.exchangeCodeForSession(code);
      ok = !!result && !result.error;
    } catch (error) {
      console.error("[auth/callback]", error);
    }
  }

  return NextResponse.redirect(
    new URL(ok ? "/games" : "/auth?error=oauth", request.url),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
