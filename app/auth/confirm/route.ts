import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Enlace del correo de confirmación. */
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  let ok = false;

  // "email" es el único tipo que envía la plantilla "Confirm signup".
  if (tokenHash && type === "email") {
    try {
      const supabase = await createClient();
      const result = await supabase?.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      ok = !!result && !result.error;
    } catch (error) {
      console.error("[auth/confirm]", error);
    }
  }

  return NextResponse.redirect(
    new URL(ok ? "/games" : "/auth?error=confirm", request.url),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
