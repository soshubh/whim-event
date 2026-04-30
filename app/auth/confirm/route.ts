import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { ensureUserBootstrap } from "@/lib/authz";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = normalizeNext(searchParams.get("next"));
  const redirectTo = request.nextUrl.clone();
  redirectTo.pathname = next;
  redirectTo.search = "";

  if (tokenHash && type) {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (!error && user) {
      await ensureUserBootstrap(user);
      return NextResponse.redirect(redirectTo);
    }
  }

  redirectTo.pathname = "/login";
  redirectTo.searchParams.set("error", "Login link could not be verified. Request a new OTP.");
  redirectTo.searchParams.set("next", next);
  return NextResponse.redirect(redirectTo);
}

function normalizeNext(value: string | null) {
  const next = value || "/";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
