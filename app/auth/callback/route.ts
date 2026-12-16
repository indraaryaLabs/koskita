import { NextResponse, type NextRequest } from "next/server";
import { authDestination } from "@/lib/auth-redirect";
import { createServerClient } from "@supabase/ssr";

export async function GET(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = authDestination(searchParams.get("next"));

  if (!url || !anon) {
    return NextResponse.redirect(`${origin}/login?err=setup`);
  }

  if (!code) return NextResponse.redirect(new URL("/login?err=auth", origin));
  const response = NextResponse.redirect(new URL(next, origin));

  try {
    const supabase = createServerClient(url, anon, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (tocookie: { name: string; value: string; options?: Record<string, unknown> }[]) => {
          for (const { name, value, options } of tocookie) {
            response.cookies.set(name, value, options);
          }
        },
      },
    });
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return NextResponse.redirect(`${origin}/login?err=auth`);
      }
    }
  } catch {
    return NextResponse.redirect(`${origin}/login?err=auth`);
  }

  return response;
}
